# OfficeDecorationsWeb
办公室好物网站
# DeskStyle —— 办公桌布置推荐 & AI 优化平台

## 运行快速开始（MVP）

仓库现在包含两个最小可运行的服务，方便按照 README 中的技术方案直接验证接口链路：

- `desk-api`：Node.js + Express 的业务 API，内置种子数据，覆盖用户注册/登录、内容流、AI 任务创建与查询、商品管理等接口。
- `desk-ai`：FastAPI 编写的 AI Mock 服务，提供 `/optimize` 接口返回结构化的优化建议与商品推荐。
- `desk-web`：纯静态前端示例页，直接调用 `desk-api`，体验登录、内容流、商品列表与 AI 优化流程。

### 启动 desk-api

> 依赖：Node.js 18+，`npm` 可访问公共 registry。

1. 安装依赖：
   ```bash
   cd desk-api
   npm install
   ```
2. 启动服务（默认端口 3001）：
   ```bash
   npm start
   ```
3. 健康检查：`curl http://localhost:3001/health`
4. 验证种子数据（示例）：
   ```bash
   # 登录并获取 token
   curl -X POST http://localhost:3001/api/users/login \
     -H 'Content-Type: application/json' \
     -d '{"email":"admin@example.com","password":"Admin123!"}'
   
   # 拉取推荐流
   curl http://localhost:3001/api/posts
   ```

主要接口（详见 `desk-api/docs/openapi.yaml`）：
- `POST /api/users/register`、`POST /api/users/login`、`GET /api/users/me`
- `GET /api/posts`、`GET /api/posts/{id}`、`POST /api/posts`、`POST /api/posts/{id}/like|favorite`
- `POST /api/desk-optimize`（创建 AI 任务，返回 job_id）
- `GET /api/desk-optimize/{job_id}`（查询 AI 任务状态/结果）
- `GET /api/products`、`GET /api/products/{id}`、`POST /api/admin/products`

种子用户：`admin@example.com / Admin123!`（admin 权限，便于创建商品）。

### 启动 desk-ai（可选 Mock 服务）

> 依赖：Python 3.10+，建议使用虚拟环境（`python -m venv .venv && source .venv/bin/activate`）。

1. 安装依赖：
   ```bash
   cd desk-ai
   pip install -r requirements.txt
   ```
2. 运行服务（默认端口 8000）：
   ```bash
   uvicorn main:app --reload --port 8000
   ```
3. 健康检查：`curl http://localhost:8000/health`
4. 联调示例：在 `desk-api` 跑起来后，创建 AI 任务 → 查询任务状态：
   ```bash
   # 创建任务
   curl -X POST http://localhost:3001/api/desk-optimize \
     -H 'Content-Type: application/json' \
     -d '{"desired_style":"minimal","budget_min":500,"budget_max":2000}'
   # 假设返回 {"job_id":"<id>"}
   curl http://localhost:3001/api/desk-optimize/<id>
   ```

默认 `/optimize` 会根据请求体返回示例化的优化建议与商品清单，可替换为真实模型逻辑。

### 启动 desk-web（前端静态页）

> 依赖：有 Python 环境即可，使用内置 `http.server` 启动静态服务；也可用任意本地静态服务器。

1. 确保 `desk-api` 已运行在 `http://localhost:3001`。
2. 启动静态服务（默认端口 3000，可自定）：
   ```bash
   cd desk-web
   python -m http.server 3000
   ```
3. 打开浏览器访问 `http://localhost:3000`：
   - 用 `admin@example.com / Admin123!` 登录，页面会保存 Token。
   - 「桌面灵感」区展示 posts，可点赞/收藏。
   - 「推荐商品」区展示商品种子。
   - 「AI 优化」区创建任务并自动轮询结果，显示摘要、布局建议与商品推荐。

如需与非本地 API 对接，可在 `desk-web/app.js` 顶部修改 `API_BASE`。

本项目是一个专注于 **办公桌/桌面布置** 的垂直网站，包含：

1. 类似「小红书」的桌面布置内容推荐流（图文/视频 + 商品清单 + 点赞收藏）。
2. 一个 AI 工具：用户上传办公桌照片 → AI 分析 & 输出优化方案 → 给出效果说明 + 商品购买清单。

> 本 README 面向开发/架构同学，用于快速理解业务 & 对应技术设计，方便直接开工。

---

## 1. 产品概览

### 1.1 产品目标

- 帮用户：从「乱桌面」变成「好看 + 好用的桌面」，最大程度降低思考和决策成本。
- 对平台：沉淀桌面案例库 + 商品库，通过导购/广告等方式变现。

### 1.2 核心功能模块

1. **内容推荐流（类似小红书）**
   - 瀑布流列表：封面图/视频缩略图 + 标题 + 简介 + 点赞数。
   - 内容详情：图文/视频 + 布置文案 + 物品列表（名称 + 链接 + 价格）。
   - 点赞 / 收藏 / 分享。

2. **AI 办公桌优化工具**
   - 用户上传办公桌图片。
   - 选择偏好：风格（极简/原木/赛博等）、预算范围、是否保留现有设备。
   - AI 分析当前桌面：
     - 识别桌面、显示器、键盘、鼠标、收纳等。
     - 诊断问题：杂乱、色彩不统一、光线不佳等。
   - 生成结果：
     - 文本优化建议（布局说明、整理建议）。
     - 商品推荐清单（带预算、链接、推荐理由）。
     - （后续可选）优化后效果图。

3. **用户体系**
   - 登录注册（邮箱/手机号，后期可扩展第三方登录）。
   - 我的收藏、我的 AI 方案、我的投稿。

4. **后台管理（初版）**
   - 内容管理（帖子创建、编辑、上下线）。
   - 商品管理（商品录入、标签、价格、链接）。
   - AI 任务结果查看、必要时人工修正。

---

## 2. 技术栈与整体架构

### 2.1 技术栈建议

- **前端**
  - React + Next.js（SSR + SEO 友好）
  - 样式：Tailwind CSS / Ant Design（二选一或组合）
  - 数据请求 & 状态：React Query / Axios

- **后端**
  - Node.js + NestJS / Express
  - RESTful API（后期可演进为 GraphQL）

- **数据库**
  - PostgreSQL 或 MySQL（二选一）

- **对象存储**
  - 云对象存储（如 AWS S3 / 阿里云 OSS），用于图片/视频文件

- **AI 服务**
  - Python + FastAPI（`desk-ai` 服务）
  - 职责：图像分析、调用模型生成文案、商品推荐逻辑、（可选）图像生成/编辑

- **部署**
  - 容器：Docker
  - 网关：Nginx
  - 云环境：任意（如 K8s / 云厂商容器服务）

### 2.2 模块划分

- `desk-web`：前端 Web 项目
- `desk-api`：主业务后端 API
- `desk-ai`：AI 处理服务
- `db`：关系型数据库
- `oss`：对象存储（图片/视频）

### 2.3 请求流示例

1. 首页内容：
   - 浏览器 → `desk-web` → `desk-api` → DB → 返回内容列表。
2. 上传桌面照：
   - 浏览器 → `desk-web` → `desk-api`（校验 & 创建 AI 任务）→ 上传图片到 OSS → `desk-api` 将任务写入 DB + 发送到队列 → `desk-ai` 消费任务，写回结果 → 前端轮询查询结果。

---

## 3. 数据模型设计（简化版）

> 仅列核心表字段，实际实现可在此基础上扩展。

### 3.1 用户相关

**users**

- `id` (PK)
- `nickname`
- `avatar_url`
- `email` / `phone`
- `password_hash`
- `role`（`user` / `admin`）
- `created_at`
- `updated_at`

---

### 3.2 内容 & 媒体

**posts**（桌面推荐内容）

- `id` (PK)
- `author_id` (FK → users.id)
- `title`
- `summary`
- `content_rich`（富文本/Markdown）
- `cover_media_id` (FK → media.id)
- `tags`（JSON，如：["极简","预算1000内"]）
- `status`（`draft` / `published`）
- `like_count`
- `favorite_count`
- `created_at`
- `updated_at`

**media**（图片/视频）

- `id` (PK)
- `url`
- `type`（`image` / `video`）
- `duration`（视频时长，可空）
- `extra_meta`（JSON，如分辨率）
- `created_at`

---

### 3.3 点赞 & 收藏

**post_likes**

- `id` (PK)
- `post_id` (FK → posts.id)
- `user_id` (FK → users.id)
- `created_at`
- 唯一索引：(`post_id`,`user_id`)

**post_favorites**

- `id` (PK)
- `post_id`
- `user_id`
- `created_at`
- 唯一索引：(`post_id`,`user_id`)

---

### 3.4 AI 办公桌优化

**desk_optimize_jobs**

- `id` (PK)
- `user_id`
- `input_image_media_id` (FK → media.id)
- `desired_style`（字符串/ENUM，如 `"minimal"`）
- `budget_min`
- `budget_max`
- `keep_existing_devices`（bool）
- `status`（`pending` / `processing` / `success` / `failed`）
- `result_summary_text`（整体建议）
- `result_layout_text`（详细布局说明）
- `result_image_media_id`（FK → media.id，可空，用于效果图）
- `error_message`
- `created_at`
- `updated_at`

**desk_recommend_products**

- `id` (PK)
- `job_id` (FK → desk_optimize_jobs.id)
- `product_id` (FK → products.id)
- `reason_text`
- `sort_order`

---

### 3.5 商品相关

**products**

- `id` (PK)
- `name`
- `description`
- `category`（显示器/键盘/灯/收纳/摆件等）
- `price`
- `currency`
- `cover_media_id`
- `external_url`（购买链接）
- `tags`（JSON）
- `created_at`
- `updated_at`

---

## 4. API 设计（草案）

> 后续可以抽成 OpenAPI/Swagger 文档，这里先列主要 Endpoint。

### 4.1 鉴权 & 用户

- `POST /api/auth/register`
  - 注册
- `POST /api/auth/login`
  - 登录，返回 token
- `GET  /api/users/me`
  - 获取当前登录用户信息

### 4.2 内容（推荐流）

- `GET /api/posts`
  - Query 参数：
    - `page`, `page_size`
    - `tag` / `style`
    - `budget_min`, `budget_max`
- `GET /api/posts/{id}`
  - 获取内容详情（含商品清单）
- `POST /api/posts`（需要登录）
  - 创建内容（用户投稿/后台投稿）
- `POST /api/posts/{id}/like`
- `DELETE /api/posts/{id}/like`
- `POST /api/posts/{id}/favorite`
- `DELETE /api/posts/{id}/favorite`

### 4.3 AI 办公桌优化

- `POST /api/desk-optimize`
  - 类型：`multipart/form-data`
  - Body：
    - `image_file`
    - `desired_style`
    - `budget_min`
    - `budget_max`
    - `keep_existing_devices`
  - 返回：
    - `job_id`

- `GET /api/desk-optimize/{job_id}`
  - 返回：
    - `status`
    - `result_summary_text`
    - `result_layout_text`
    - `result_image_url`（可空）
    - `products`: `[{id, name, price, external_url, reason_text}]`

> 前端拿到 `job_id` 后轮询此接口直到 `status = success/failed`。

### 4.4 商品

- `GET /api/products`
- `GET /api/products/{id}`
- `POST /api/admin/products`（后台使用）

---

## 5. AI 服务流程（`desk-ai`）

### 5.1 任务生命周期

1. 用户上传图片 → `POST /api/desk-optimize`
2. `desk-api`：
   - 校验 & 上传图片到 OSS；
   - 创建 `desk_optimize_jobs` 记录，`status = pending`；
   - 将任务写入队列（如 Redis 队列）；
   - 返回 `job_id`。
3. `desk-ai` 服务：
   - 从队列拉取任务；
   - 下载图片；
   - 图像分析：
     - 物体检测（桌面、显示器、键盘、鼠标、收纳、装饰等）。
   - 文案生成：
     - 使用 LLM 根据识别结果 + 用户风格 + 预算生成：
       - `result_summary_text`：总体优化建议。
       - `result_layout_text`：区域布局说明。
   - 商品推荐：
     - 根据风格 + 预算从 `products` 表筛选候选商品（按标签/价格等规则）。
     - 将结果写入 `desk_recommend_products`。
   - 可选：调用图像生成/编辑模型生成效果图 → 上传 OSS → 写入 `result_image_media_id`。
   - 更新 `desk_optimize_jobs.status = success` or `failed` + `error_message`。
4. 前端轮询结果接口，展示方案 & 商品列表。

---

## 6. 开发优先级（MVP）

### 6.1 P0（首期必须实现）

- 用户系统（注册、登录、获取当前用户）
- 内容系统：
  - 图文内容发布（先由后台/内部使用）
  - 推荐流列表
  - 内容详情
  - 点赞、收藏
- AI 优化工具：
  - 图片上传 & 存储
  - AI 任务创建
  - 后端对接 `desk-ai` 的简化版本：
    - 即使前期只返回模板化文案 + 静态商品清单，也先打通链路。
  - 查询 AI 结果接口

### 6.2 P1（第二阶段）

- 条件筛选（风格/预算/场景）
- 用户投稿入口（前台）
- 简单后台管理 UI
- 初步接入真实图像检测/LLM 模型

### 6.3 P2（后续迭代）

- AI 生成/编辑桌面效果图
- 评论系统、评分系统
- 积分/会员体系
- 电商导购/返佣接入

---

## 7. 非功能性要求（简要）

- **安全**
  - 鉴权：JWT / session。
  - 上传限制：图片类型/大小校验，拒绝可执行文件。
  - 频控：点赞、AI 调用频率限制（IP + 用户维度）。

- **性能**
  - 列表分页 + 简单缓存。
  - 首页 & 主要内容的 SSR 支持 SEO。
  - AI 任务异步、后台执行，避免长时间阻塞。

- **运维**
  - 使用 Docker 容器化。
  - Nginx 作为反向代理 & 静态资源服务。
  - 监控指标：
    - 请求量、错误率、响应时间。
    - AI 任务成功率 & 平均耗时。

---

## 8. 后续工作建议（给 Codex/开发使用）

1. 根据本 README：
   - 初始化 monorepo 或前后端分 repo，搭好基础目录结构。
2. 把上述 API 列表整理为 OpenAPI (Swagger) 规范：
   - `backend/docs/openapi.yaml`
3. 先实现 P0 功能：
   - 用户系统 + 内容列表/详情；
   - AI 任务创建 & 查询（结果先用 Mock 数据）。
4. 在 `desk-ai` 中逐步替换：
   - 从规则模板 → 简单模型 → 更复杂的图像+LLM 方案。

> 若需要，我可以进一步输出：  
> - 项目目录结构示例（前端/后端/AI 服务）；  
> - OpenAPI 3.0 草稿；  
> - 各模块的「开发任务拆解清单（Story/Ticket 模板）」。
