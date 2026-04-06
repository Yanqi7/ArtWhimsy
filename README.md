# ArtWhimsy / 艺想天开

面向乡村幼儿园与小学场景的实时协作画板 MVP。

ArtWhimsy 以“跨地区协同合画”为核心，提供实时画布、预约大厅、每日一画、积分商城、登录注册、贴纸素材与互动聊天等能力，兼顾低配置设备、弱网络环境和移动端访问。

## 功能特性

### 核心画板
- 实时协作画布，支持多用户同房间绘制
- 画笔、橡皮擦、多种笔触效果
- 实时在线人数与成员状态
- 纸张主题切换
- 贴纸系统，支持同步、移动、旋转、缩放
- 新用户进入房间自动同步当前画布状态

### 内容模块
- 首页内容导航与功能入口
- 共享画布预约大厅
- 每日一画挑战
- 积分商城
- AI 助手接口占位

### 账号与数据
- 用户注册 / 登录 / 登录态恢复
- MySQL 8 持久化数据
- 登录后进入画板与兑换流程

### 访问适配
- 响应式布局，支持桌面端与移动端
- 前端按当前访问主机名自动推导 API / WebSocket 地址
- 适合局域网下手机访问电脑开发环境

## 技术栈

### Frontend
- Vite
- React
- React Router
- Tailwind CSS v4

### Backend
- FastAPI
- WebSocket
- PyMySQL
- 基于 `.env + settings.py` 的配置加载

## 项目结构

```text
ArtWhimsy/
├─ frontend/
│  ├─ src/
│  │  ├─ assets/
│  │  ├─ components/
│  │  ├─ context/
│  │  ├─ hooks/
│  │  ├─ lib/
│  │  └─ pages/
│  ├─ .env.example
│  └─ package.json
├─ backend/
│  ├─ .env.example
│  ├─ settings.py
│  └─ main.py
├─ start-backend.ps1
├─ start-frontend.ps1
├─ start-dev.ps1
├─ start-backend.cmd
├─ start-frontend.cmd
└─ start-dev.cmd
```

## 环境要求
- Node.js 18+
- npm 9+
- Python 3.9+
- MySQL 8+

## 快速开始

### 1. 安装前端依赖

```bash
npm --prefix frontend install
```

### 2. 配置后端环境变量
复制：

```text
backend/.env.example -> backend/.env
```

示例配置：

```env
ARTWHIMSY_APP_NAME=ArtWhimsy Backend
ARTWHIMSY_APP_HOST=0.0.0.0
ARTWHIMSY_APP_PORT=8000
ARTWHIMSY_APP_RELOAD=true
ARTWHIMSY_CORS_ORIGINS=*

ARTWHIMSY_DB_HOST=127.0.0.1
ARTWHIMSY_DB_PORT=3306
ARTWHIMSY_DB_NAME=artwhimsy
ARTWHIMSY_DB_USER=your_mysql_user
ARTWHIMSY_DB_PASSWORD=your_mysql_password

ARTWHIMSY_SESSION_DAYS=14
```

> 注意：不要提交真实的 `.env` 文件。

### 3. 前端环境变量
复制：

```text
frontend/.env.example -> frontend/.env
```

推荐只配置端口：

```env
VITE_API_PORT=8010
VITE_WS_PORT=8010
```

如果你这样配置，请保证后端端口和前端指向的端口一致。例如把 `backend/.env` 中的 `ARTWHIMSY_APP_PORT` 也改成 `8010`。

## 启动方式

### 方式一：使用脚本

后端：

```bash
start-backend.cmd
```

前端：

```bash
start-frontend.cmd
```

同时启动：

```bash
start-dev.cmd
```

### 方式二：手动启动

后端：

```bash
py -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

前端：

```bash
npm --prefix frontend run dev -- --host 0.0.0.0
```

## 常用命令

### Frontend
```bash
npm --prefix frontend run dev
npm --prefix frontend run build
npm --prefix frontend run lint
npm --prefix frontend run preview
```

### Backend
```bash
py -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
py -m py_compile backend/main.py
```

## 数据库说明

后端启动时会自动初始化数据库结构，并填充一部分演示数据，包括：
- 用户
- 房间 / 大厅数据
- 每日挑战
- 商城商品
- 贴纸素材

数据库表主要包括：
- `users`
- `user_sessions`
- `lobbies`
- `challenges`
- `shop_items`
- `stickers`
- `artworks`
- `chat_messages`
- `point_redemptions`

## 局域网 / 手机访问

如果手机和电脑在同一个局域网：

1. 后端使用 `0.0.0.0` 启动
2. 前端使用 `--host 0.0.0.0` 启动
3. 手机访问电脑局域网 IP，例如：

```text
http://192.168.1.20:5173
```

前端会根据当前访问主机自动推导 API / WebSocket 地址；如果你在 `frontend/.env` 中显式指定了 `VITE_API_BASE` 或 `VITE_WS_BASE`，请不要写死为 `127.0.0.1`，否则手机会请求到手机本机。

## 开发注意事项
- 不要提交 `backend/.env` 和 `frontend/.env`
- 不要提交 `node_modules`、`dist`、`__pycache__`
- 当前后端允许 `CORS=*`，仅适用于开发环境
- 画布历史同步当前为服务运行期内存态同步，服务重启后房间临时画面会丢失

## GitHub

仓库地址：

```text
https://github.com/Yanqi7/ArtWhimsy.git
```

## License

当前仓库未单独声明许可证；如需正式开源发布，建议补充 `LICENSE` 文件。
