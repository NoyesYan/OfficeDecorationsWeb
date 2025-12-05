const API_BASE = 'http://localhost:3001';
let token = localStorage.getItem('deskstyle_token') || '';

const loginForm = document.getElementById('login-form');
const loginStatus = document.getElementById('login-status');
const logoutBtn = document.getElementById('logout-btn');
const postList = document.getElementById('post-list');
const refreshPostsBtn = document.getElementById('refresh-posts');
const productList = document.getElementById('product-list');
const refreshProductsBtn = document.getElementById('refresh-products');
const aiForm = document.getElementById('ai-form');
const aiStatus = document.getElementById('ai-status');
const aiResult = document.getElementById('ai-result');
const runAiBtn = document.getElementById('run-ai');

function setToken(newToken) {
  token = newToken;
  if (newToken) {
    localStorage.setItem('deskstyle_token', newToken);
    loginStatus.textContent = '已登录';
    loginStatus.style.color = '#4ade80';
  } else {
    localStorage.removeItem('deskstyle_token');
    loginStatus.textContent = '未登录';
    loginStatus.style.color = '';
  }
}

function withAuth(headers = {}) {
  if (token) {
    return { ...headers, Authorization: `Bearer ${token}` };
  }
  return headers;
}

function formatTags(tags) {
  if (!tags || !tags.length) return '';
  return tags
    .map((tag) => `<span class="tag">${tag}</span>`)
    .join(' ');
}

async function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  loginStatus.textContent = '登录中...';
  try {
    const res = await fetch(`${API_BASE}/api/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const body = await res.json();
      throw new Error(body.message || '登录失败');
    }
    const data = await res.json();
    setToken(data.token);
    loginStatus.textContent = `欢迎 ${data.user?.nickname || ''}`;
    loadPosts();
  } catch (error) {
    loginStatus.textContent = error.message;
    loginStatus.style.color = '#f87171';
  }
}

async function loadPosts() {
  postList.innerHTML = '<p class="status">加载中...</p>';
  const res = await fetch(`${API_BASE}/api/posts`);
  const data = await res.json();
  if (!Array.isArray(data.items)) {
    postList.innerHTML = '<p class="status">没有数据</p>';
    return;
  }

  postList.innerHTML = data.items
    .map(
      (post) => `
      <article class="card">
        <div class="meta">${new Date(post.created_at).toLocaleDateString('zh-CN')} · ${
        post.likes
      } 赞 · ${post.favorites} 收藏</div>
        <h3>${post.title}</h3>
        <p>${post.summary}</p>
        <div>${formatTags(post.tags)}</div>
        <div class="actions">
          <button class="btn ghost" data-action="like" data-id="${post.id}">点赞</button>
          <button class="btn ghost" data-action="fav" data-id="${post.id}">收藏</button>
        </div>
      </article>
    `
    )
    .join('');
}

postList.addEventListener('click', async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const action = target.dataset.action;
  const id = target.dataset.id;
  if (!action || !id) return;
  if (!token) {
    loginStatus.textContent = '请先登录以点赞/收藏';
    loginStatus.style.color = '#facc15';
    return;
  }
  target.textContent = '提交中...';
  const endpoint = action === 'like' ? 'like' : 'favorite';
  const res = await fetch(`${API_BASE}/api/posts/${id}/${endpoint}`, {
    method: 'POST',
    headers: withAuth({ 'Content-Type': 'application/json' })
  });
  if (!res.ok) {
    target.textContent = '失败，请重试';
    return;
  }
  const data = await res.json();
  target.textContent = action === 'like' ? `已赞 ${data.likes}` : `已收藏 ${data.favorites}`;
});

async function loadProducts() {
  productList.innerHTML = '<p class="status">加载中...</p>';
  const res = await fetch(`${API_BASE}/api/products`);
  const data = await res.json();
  if (!Array.isArray(data)) {
    productList.innerHTML = '<p class="status">没有数据</p>';
    return;
  }
  productList.innerHTML = data
    .map(
      (item) => `
      <article class="card">
        <h3>${item.name}</h3>
        <div class="meta">¥${item.price} · ${item.tags?.join(' / ') || '推荐好物'}</div>
        <p>${item.reason_text || '实用的桌面好物'}</p>
        <a class="link" href="${item.external_url}" target="_blank" rel="noreferrer">查看链接 →</a>
      </article>
    `
    )
    .join('');
}

async function createOptimizeJob(event) {
  if (event) event.preventDefault();
  if (!token) {
    aiStatus.textContent = '请先登录';
    aiStatus.style.color = '#facc15';
    return;
  }
  aiStatus.textContent = '创建任务中...';
  aiStatus.style.color = '';
  aiResult.innerHTML = '';

  const payload = {
    desired_style: document.getElementById('desired_style').value,
    budget_min: Number.parseInt(document.getElementById('budget_min').value || '0', 10),
    budget_max: Number.parseInt(document.getElementById('budget_max').value || '0', 10),
    keep_existing_devices: document.getElementById('keep_devices').checked
  };

  try {
    const res = await fetch(`${API_BASE}/api/desk-optimize`, {
      method: 'POST',
      headers: withAuth({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const body = await res.json();
      throw new Error(body.message || '创建任务失败');
    }
    const data = await res.json();
    aiStatus.textContent = '任务已创建，开始轮询...';
    pollJob(data.job_id);
  } catch (error) {
    aiStatus.textContent = error.message;
    aiStatus.style.color = '#f87171';
  }
}

async function pollJob(jobId) {
  const interval = setInterval(async () => {
    const res = await fetch(`${API_BASE}/api/desk-optimize/${jobId}`, {
      headers: withAuth()
    });
    if (!res.ok) {
      aiStatus.textContent = '查询失败';
      aiStatus.style.color = '#f87171';
      clearInterval(interval);
      return;
    }
    const job = await res.json();
    aiStatus.textContent = `状态：${job.status}`;
    if (job.status === 'success') {
      aiStatus.style.color = '#4ade80';
      renderJobResult(job);
      clearInterval(interval);
    }
  }, 800);
}

function renderJobResult(job) {
  const productsHtml = (job.result_products || [])
    .map((p) => `<li>${p.name} · ¥${p.price} · <a class="link" href="${p.external_url}" target="_blank">链接</a></li>`)
    .join('');
  aiResult.innerHTML = `
    <h4>摘要</h4>
    <p>${job.result_summary_text || '暂无摘要'}</p>
    <h4>布局建议</h4>
    <p>${job.result_layout_text || '暂无布局'}</p>
    <h4>商品推荐</h4>
    <ul>${productsHtml}</ul>
    ${job.result_image_url ? `<img src="${job.result_image_url}" alt="优化后预览" style="max-width:100%; border-radius: 8px; margin-top:8px;" />` : ''}
  `;
}

loginForm.addEventListener('submit', handleLogin);
logoutBtn.addEventListener('click', () => setToken(''));
refreshPostsBtn.addEventListener('click', loadPosts);
refreshProductsBtn.addEventListener('click', loadProducts);
aiForm.addEventListener('submit', createOptimizeJob);
runAiBtn.addEventListener('click', createOptimizeJob);

// 初始化
if (token) {
  loginStatus.textContent = '已登录';
  loginStatus.style.color = '#4ade80';
}
loadPosts();
loadProducts();
