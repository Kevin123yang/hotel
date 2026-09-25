# 家庭旅馆房态查询（第一版）

一个用于学习 React、Node.js/Express 与 PostgreSQL 配合的本地项目。预订数据保存在本机 PostgreSQL 中。

## 目录

```text
hotel/
├── frontend/                 # React + Vite 页面，通过 HTTP 请求后端
│   └── src/
│       ├── api.js            # API 请求入口
│       ├── App.jsx           # 数据状态管理与组件组合
│       ├── components/       # 主页、日期、摘要和房态表格组件
│       └── styles.css        # 响应式表格样式
└── backend/                  # Node.js + Express API
    └── src/
        ├── db/               # PostgreSQL 连接池
        ├── repositories/     # PostgreSQL 查询和数据写入
        ├── services/         # 房态计算等业务规则
        ├── controllers/      # 读取请求参数并组织 HTTP 响应
        ├── routes/           # 定义 API 地址与 controller 的对应关系
        ├── utils/            # 纯日历日期工具
        ├── app.js            # 组装各层和 Express 中间件
        └── server.js         # 启动服务
```

## 安装

在 `hotel` 目录运行：

```bash
npm run install:all
```

## PostgreSQL

本机开发连接写在 `backend/.env`，示例格式见 `backend/.env.example`。首次创建数据库后运行：

```bash
createdb hotel
psql hotel -v ON_ERROR_STOP=1 -f backend/sql/001_create_tables.sql
```

该 SQL 会创建房间与预订表、10 个房间，以及防止同一房间日期重叠的约束；不会自动创建客人或预订。

## 启动（使用两个终端）

终端 1：

```bash
cd backend
npm run dev
```

终端 2：

```bash
cd frontend
npm run dev
```

然后打开 Vite 输出的本地地址（通常是 <http://localhost:5173>）。后端默认运行在 <http://localhost:3001>。

## 检查

```bash
npm test
npm run build
```

接口：

```text
GET    /api/availability?start=YYYY-MM-DD
POST   /api/bookings
PATCH  /api/bookings/:id
DELETE /api/bookings/:id
```

房态页中点击空房可新增预订；点击已占用可查看、更新或删除。删除后页面会重新读取数据库，对应日期恢复为空房。

## 免费托管：Render + Neon

仓库根目录的 `render.yaml` 会在 Render 创建一个 Express Web Service 和一个 React Static Site。数据库使用 Neon PostgreSQL。

1. 在 Neon 创建免费 PostgreSQL 项目，复制带 `-pooler` 的连接字符串。
2. 将本项目提交并推送到 GitHub。
3. 在 Render 选择 **New Blueprint**，连接 GitHub 仓库并读取 `render.yaml`。
4. 后端环境变量 `DATABASE_URL` 填写 Neon 连接字符串。
5. 创建后，将后端 `FRONTEND_URL` 设置为实际的 React 地址，例如 `https://family-inn-web.onrender.com`。
6. 将前端 `VITE_API_URL` 设置为实际的 Express 地址，例如 `https://family-inn-api.onrender.com`，然后重新部署前端。

`VITE_API_URL` 会在前端构建时写入静态文件；修改后必须重新构建。`DATABASE_URL` 只能配置在后端，不能放入任何 `VITE_` 变量。

Render 启动后端时会执行 `npm run db:migrate`，自动创建表和 10 个房间，不会创建客人或预订。React Router 的 `/* → /index.html` 重写也已包含在 `render.yaml` 中。
