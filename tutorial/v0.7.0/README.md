# 从零制作赛博朋克文字跑团 — 教程总览 (v0.7.0)

> 适合：有基础编程概念，但没碰过 Vue + Flask + MySQL 的新手

---

## 你需要什么

| 工具 | 下载 | 用途 |
|------|------|------|
| **VS Code** | https://code.visualstudio.com | 前端编辑器 |
| **PyCharm** | https://www.jetbrains.com/pycharm | 后端编辑器（可选，VS Code 也行） |
| **Node.js ≥18** | https://nodejs.org | 前端环境 |
| **Python ≥3.9** | https://www.anaconda.com | 后端环境 |
| **MySQL ≥5.7** | https://dev.mysql.com/downloads | 数据库 |
| **DeepSeek API Key** | https://platform.deepseek.com | AI 大脑 |

装好后终端验证：
```bash
node -v        # → v18+
npm -v         # → 9+
python --version  # → 3.9+
mysql --version   # → 5.7+
```

---

## 教程结构

按顺序读，每篇 20-40 分钟。

### 📖 新手先读这篇

| 篇 | 内容 | 时长 |
|----|------|------|
| [**00 完整教程**](./00-完整教程-v0.7.0.md) | 项目总览 + 速查卡片 + 一页看懂全貌 | 15 分钟 |

### 🔧 深入详解（按顺序）

| 篇 | 内容 | 学到什么 |
|----|------|----------|
| [**01 项目初始化**](./01-项目初始化详解.md) | Vite + Vue + Pinia + Router + 色板 | 骨架怎么搭、每个文件为什么存在 |
| [**02 前端核心**](./02-前端核心详解.md) | Store 怎么写、组件怎么通信、数据怎么流转 | 响应式系统、CSS Grid 三栏布局 |
| [**03 后端核心**](./03-后端核心详解.md) | Flask 路由、DeepSeek API 调用、两次流水线 | Blueprint、Prompt 工程、httpx 异步 |
| [**04 AI 与标记**](./04-AI与标记系统详解.md) | 19 种标记协议、全链路调试 | Prompt 怎么写、AI 怎么变成 DM |
| [**05 数据库与账户**](./05-数据库与账户详解.md) | MySQL 表设计、SQLAlchemy、认证全流程 | 注册/登录/存档怎么存的 |

---

## 最终你会得到

一个可运行的赛博朋克文字跑团游戏：

```
浏览器打开 → 注册账户 → 创建角色 → 进入新檀香山
  → 左侧像素地图 → 中间 AI DM 叙事 → 右侧角色状态+义体+音乐
  → 你输入行动 → 骰子检定 → 义体获取 → 人性变化 → 战斗/深潜
  → 存档到数据库 → 退出 → 换电脑登录 → 继续游戏
```

---

## 项目使用的技术（一句话解释）

| 技术 | 干什么的 |
|------|----------|
| **Vue 3** | 数据变了页面自动变（响应式） |
| **Pinia** | 全局数据仓库（角色/对话/世界） |
| **Vue Router** | 页面切换（登录→首页→游戏） |
| **SCSS** | 更好看的 CSS（变量/嵌套） |
| **Vite** | 秒启开发服务器 |
| **Flask** | Python 后端（路由/认证/存档） |
| **SQLAlchemy** | Python 操作数据库（不用写 SQL） |
| **MySQL** | 存账户和存档 |
| **DeepSeek API** | AI 大脑 — 接收 Prompt → 返回叙事 |
| **httpx** | Python 异步 HTTP 客户端 |

---

## 核心架构一图流

```
浏览器 (Vue 3)                 Flask (Python)              DeepSeek
┌─────────────┐   POST/api/turn ┌──────────────┐    HTTP    ┌──────┐
│ GameBoard   │ ───────────────→│ turn.py       │ ─────────→│ AI   │
│ MapPanel    │                 │  调用1: 叙事   │ ←─────────│      │
│ StatusPanel │ ←───────────────│  调用2: 提取   │    JSON    │      │
│ MessageBox  │   JSON           │  merge+兜底    │           └──────┘
│ CombatPanel │                 └──────┬───────┘
│ DiceRoller  │                        │
│ ChoicePanel │   POST/api/saves       │ SQLAlchemy
│ InputPanel  │ ───────────────────────┤
│ SaveManager │ ←──────────────────────┤
└─────────────┘   JSON                 ↓
                                  ┌──────────┐
                                  │ MySQL     │
                                  │ users     │
                                  │ saves     │
                                  └──────────┘
```

---

## 版本历史

| 版本 | 核心变化 |
|------|----------|
| v0.1.0 | Vue 3 骨架 + mock AI |
| v0.2.0 | 真实 DeepSeek 接入 + 战斗 |
| v0.3.0 | 深潜/NPC/义体替换/Bad End |
| v0.4.0 | 剧情深化 + ADV 布局 |
| v0.4.1 | 两次调用架构 |
| v0.5.0 | Express 后端化 |
| v0.5.1 | Express → Flask |
| v0.6.0 | MySQL 账户 + 数据库存档 |
| v0.7.0 | 三栏布局 + 像素地图 + 音乐 |

---

## 快速启动

```bash
# 1. 装依赖
npm install
pip install -r requirements.txt

# 2. 配置 .env（复制 .env.example 改）
cp .env.example .env  # 填 DEEPSEEK_KEY / DB_PASS / SECRET_KEY

# 3. 启动后端（PyCharm 右键 server/app.py，或）
cd server && python app.py

# 4. 启动前端
npm run dev

# 5. 浏览器 http://localhost:5173
```
