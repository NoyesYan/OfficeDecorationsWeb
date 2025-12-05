import express from 'express';
import cors from 'cors';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });

const users = [];
const posts = [];
const products = [];
const deskOptimizeJobs = new Map();
const tokens = new Map();

const seedProducts = () => {
  products.push(
    {
      id: 'prod-keyboard-01',
      name: '静音机械键盘',
      price: 699,
      external_url: 'https://example.com/keyboards/silent',
      tags: ['极简', '提升手感'],
      reason_text: '紧凑布局 + 消音结构，适合极简桌面。'
    },
    {
      id: 'prod-monitor-01',
      name: '27 寸 4K 显示器',
      price: 2599,
      external_url: 'https://example.com/monitors/4k',
      tags: ['高分辨率', '设计'],
      reason_text: '4K 分辨率带来细腻画面，支架可调节高度。'
    },
    {
      id: 'prod-lamp-01',
      name: '智能台灯',
      price: 399,
      external_url: 'https://example.com/lamps/smart',
      tags: ['护眼', '智能'],
      reason_text: '色温亮度可调，改善桌面光线。'
    }
  );
};

const seedPosts = () => {
  posts.push(
    {
      id: 'post-1',
      author_id: 'seed-admin',
      title: '极简黑白桌面布置',
      summary: '双屏 + 机械键盘 + 显示器支架，保持桌面整洁。',
      content_rich: '使用隐藏走线、显示器支架提升空间利用率，键盘鼠标选择黑白色系。',
      cover_url: 'https://images.example.com/desks/minimal.jpg',
      media_urls: ['https://images.example.com/desks/minimal.jpg'],
      likes: 32,
      favorites: 18,
      tags: ['极简', '黑白'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      products: ['prod-keyboard-01', 'prod-monitor-01']
    },
    {
      id: 'post-2',
      author_id: 'seed-admin',
      title: '原木风桌面治愈感',
      summary: '原木桌板 + 暖光灯带 + 收纳托盘，办公氛围更舒适。',
      content_rich: '桌面使用木质纹理，搭配暖色灯光和收纳托盘，笔记本支架抬高视角。',
      cover_url: 'https://images.example.com/desks/wood.jpg',
      media_urls: ['https://images.example.com/desks/wood.jpg'],
      likes: 45,
      favorites: 21,
      tags: ['原木', '舒适'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      products: ['prod-lamp-01']
    }
  );
};

const seedUsers = () => {
  const password = bcrypt.hashSync('Admin123!', 8);
  users.push({
    id: 'seed-admin',
    nickname: 'Desk Admin',
    email: 'admin@example.com',
    password_hash: password,
    role: 'admin',
    avatar_url: 'https://images.example.com/avatar/admin.png',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  });
};

seedUsers();
seedProducts();
seedPosts();

const authMiddleware = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header) {
    return res.status(401).json({ message: 'Missing Authorization header' });
  }
  const token = header.replace('Bearer ', '');
  const userId = tokens.get(token);
  if (!userId) {
    return res.status(401).json({ message: 'Invalid token' });
  }
  const user = users.find((u) => u.id === userId);
  if (!user) {
    return res.status(401).json({ message: 'User not found' });
  }
  req.user = user;
  return next();
};

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/users/register', (req, res) => {
  const { nickname, email, password } = req.body;
  if (!nickname || !email || !password) {
    return res.status(400).json({ message: 'nickname, email and password are required' });
  }
  if (users.find((user) => user.email === email)) {
    return res.status(409).json({ message: 'Email already registered' });
  }
  const id = uuidv4();
  const password_hash = bcrypt.hashSync(password, 8);
  const now = new Date().toISOString();
  const newUser = {
    id,
    nickname,
    email,
    password_hash,
    avatar_url: '',
    role: 'user',
    created_at: now,
    updated_at: now
  };
  users.push(newUser);
  const token = uuidv4();
  tokens.set(token, id);
  res.status(201).json({ user: { ...newUser, password_hash: undefined }, token });
});

app.post('/api/users/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email);
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  const token = uuidv4();
  tokens.set(token, user.id);
  res.json({ user: { ...user, password_hash: undefined }, token });
});

app.get('/api/users/me', authMiddleware, (req, res) => {
  const { password_hash, ...safeUser } = req.user;
  res.json({ user: safeUser });
});

app.get('/api/posts', (req, res) => {
  const page = Number.parseInt(req.query.page, 10) || 1;
  const pageSize = Number.parseInt(req.query.pageSize, 10) || 10;
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const items = posts.slice(start, end);
  res.json({
    page,
    pageSize,
    total: posts.length,
    items
  });
});

app.get('/api/posts/:id', (req, res) => {
  const post = posts.find((p) => p.id === req.params.id);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  return res.json(post);
});

app.post('/api/posts', authMiddleware, (req, res) => {
  const { title, summary, content_rich, tags, media_urls = [], cover_url = '', products: postProducts = [] } = req.body;
  if (!title || !summary || !content_rich) {
    return res.status(400).json({ message: 'title, summary and content_rich are required' });
  }
  const now = new Date().toISOString();
  const post = {
    id: uuidv4(),
    author_id: req.user.id,
    title,
    summary,
    content_rich,
    tags: tags || [],
    media_urls,
    cover_url,
    likes: 0,
    favorites: 0,
    products: postProducts,
    created_at: now,
    updated_at: now
  };
  posts.unshift(post);
  res.status(201).json(post);
});

app.post('/api/posts/:id/like', authMiddleware, (req, res) => {
  const post = posts.find((p) => p.id === req.params.id);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  post.likes += 1;
  post.updated_at = new Date().toISOString();
  res.json({ likes: post.likes });
});

app.post('/api/posts/:id/favorite', authMiddleware, (req, res) => {
  const post = posts.find((p) => p.id === req.params.id);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  post.favorites += 1;
  post.updated_at = new Date().toISOString();
  res.json({ favorites: post.favorites });
});

app.post('/api/desk-optimize', authMiddleware, upload.single('image'), (req, res) => {
  const { desired_style, budget_min, budget_max, keep_existing_devices } = req.body;
  const jobId = uuidv4();
  const now = new Date().toISOString();
  const job = {
    id: jobId,
    user_id: req.user.id,
    desired_style: desired_style || '极简',
    budget_min: budget_min ? Number.parseInt(budget_min, 10) : 500,
    budget_max: budget_max ? Number.parseInt(budget_max, 10) : 3000,
    keep_existing_devices: keep_existing_devices === 'true' || keep_existing_devices === true,
    status: 'pending',
    created_at: now,
    updated_at: now,
    result_summary_text: null,
    result_layout_text: null,
    result_image_url: null,
    result_products: []
  };
  deskOptimizeJobs.set(jobId, job);

  setTimeout(() => {
    const resolvedJob = deskOptimizeJobs.get(jobId);
    if (!resolvedJob) return;
    resolvedJob.status = 'success';
    resolvedJob.updated_at = new Date().toISOString();
    resolvedJob.result_summary_text = '桌面整体简约清爽，建议增加收纳与统一色调，保持显示器与键盘的对齐。';
    resolvedJob.result_layout_text = '左侧保留显示器并添加理线盒，右侧放置收纳托盘，灯具靠近显示器背部营造氛围光。';
    resolvedJob.result_image_url = 'https://images.example.com/desks/optimized.jpg';
    resolvedJob.result_products = products.slice(0, 3);
    deskOptimizeJobs.set(jobId, resolvedJob);
  }, 1200);

  res.status(202).json({ job_id: jobId });
});

app.get('/api/desk-optimize/:job_id', authMiddleware, (req, res) => {
  const job = deskOptimizeJobs.get(req.params.job_id);
  if (!job) {
    return res.status(404).json({ message: 'Job not found' });
  }
  res.json(job);
});

app.get('/api/products', (_req, res) => {
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  res.json(product);
});

app.post('/api/admin/products', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin privileges required' });
  }
  const { name, price, external_url, tags = [], reason_text = '' } = req.body;
  if (!name || !price || !external_url) {
    return res.status(400).json({ message: 'name, price and external_url are required' });
  }
  const product = {
    id: uuidv4(),
    name,
    price: Number.parseFloat(price),
    external_url,
    tags,
    reason_text
  };
  products.push(product);
  res.status(201).json(product);
});

app.listen(port, () => {
  console.log(`desk-api listening on port ${port}`);
});
