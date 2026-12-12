# 赛博朋克文字跑团 — v0.6.0 版本报告

> 状态：可运行 | 后端：Flask + MySQL | 前端：Vue 3 | 日期：2026-06-11

---

## 一、项目概述

基于 **Vue 3 + Flask** 的 AI 驱动赛博朋克文字跑团游戏。DeepSeek AI 担任 DM，玩家通过自由文本推进剧情。义体系统替代传统技能树——每件义体都是故事的一部分。v0.6.0 引入 **MySQL 账户系统**，存档绑定用户，多账户独立不混淆。

### 技术栈

| 层 | 技术 |
|----|------|
| 前端 | Vue 3.5 + Pinia 3 + Vue Router 4 |
| 后端 | Flask 3 + SQLAlchemy |
| 数据库 | MySQL 8（pymysql） |
| 样式 | SCSS + CSS Variables |
| AI | DeepSeek API（httpx 异步客户端） |
| 认证 | Token Bearer（secrets.token_hex） |
| 构建 | Vite 8 |

### 快速启动

```bash
# 0. 确保 MySQL 运行中（端口 3306）
# 1. 后端（首次启动自动建库建表）
npm run server          # → Flask :3001

# 2. 前端
npm run dev             # → Vite :5173

# 3. 浏览器打开 http://localhost:5173
#    注册 → 登录 → 新游戏
```

---

## 二、项目结构

```
cyberpunk/
├── server/                              # Flask 后端
│   ├── app.py                           # 入口（CORS + Blueprint + SQLAlchemy）
│   ├── config.py                        # 数据库连接配置
│   ├── models.py                        # SQLAlchemy User + Save 模型
│   ├── auth.py                          # 认证路由 + require_auth 装饰器
│   ├── .env                             # DEEPSEEK_KEY / DB_USER / DB_PASS ...
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── turn.py                      # POST /api/turn（叙事 + 提取 + 合并）
│   │   └── saves.py                     # GET/POST/DELETE /api/saves（需认证）
│   ├── services/
│   │   ├── __init__.py
│   │   └── deepseek.py                  # DeepSeek API 客户端（httpx 异步）
│   ├── prompts/
│   │   ├── __init__.py
│   │   ├── narrative.py                 # build_narrative_prompt()
│   │   └── extraction.py               # build_extraction_prompt()
│   └── utils/
│       ├── __init__.py
│       ├── parser.py                    # parse_dm_annotations() — 19 种标记
│       └── merge.py                     # merge_and_fallback() + 兜底
│
├── src/                                 # Vue 3 前端
│   ├── main.js                          # createApp → Pinia + Router → mount
│   ├── App.vue                          # <RouterView />
│   ├── router/index.js                  # /login → / → /setup → /game + 路由守卫
│   ├── styles/
│   │   ├── variables.scss               # 赛博朋克色板 + 字体
│   │   └── global.scss                  # reset + 滚动条 + selection
│   ├── stores/                          # ── 状态层 ──
│   │   ├── authStore.js                 # 🆕 登录状态 + token 管理
│   │   ├── gameStore.js                 # phase / turn / combat / netrun
│   │   ├── characterStore.js            # 属性 / 人性 / HP / 义体 / 物品 / 创伤
│   │   ├── implantStore.js              # 义体列表 / 槽位管理 / 激活
│   │   ├── chatStore.js                 # 消息 / 调用后端 / 标记副作用
│   │   └── worldStore.js                # 世界设定 / 地点 / NPC / 场景 / 词条
│   ├── services/                        # ── 服务层（纯函数，无 Vue 依赖）──
│   │   ├── aiService.js                 # postTurn() — 单次 POST /api/turn
│   │   ├── diceService.js               # d20/d100/多骰 + 检定判定
│   │   ├── promptBuilder.js             # parseDMAnnotations（前端仍用）
│   │   ├── combatService.js             # 攻击检定 + 距离系统 + 伤害计算
│   │   └── saveService.js               # 🆕 fetch /api/saves（替代 localStorage）
│   └── components/                      # ── 视图层 ──
│       ├── auth/                        # 🆕
│       │   └── LoginPage.vue            # 登录/注册页面
│       ├── home/HomePage.vue            # 首页（🆕 用户名 + 退出）
│       ├── setup/SetupWizard.vue        # 角色创建 + 属性分配
│       ├── game/                        # 游戏核心组件
│       │   ├── GameBoard.vue            # ADV 布局容器
│       │   ├── SceneView.vue            # 场景名 + 氛围
│       │   ├── LocationBar.vue          # 可探索地点
│       │   ├── NpcBar.vue               # 在场 NPC 可点击栏
│       │   ├── MessageBox.vue           # 叙事滚动区
│       │   ├── ChoicePanel.vue          # 选项区
│       │   ├── InputPanel.vue           # 自由文本输入
│       │   ├── CombatPanel.vue          # 战斗面板
│       │   ├── NetrunPanel.vue          # 深潜面板
│       │   ├── DiceRoller.vue           # 骰子弹窗
│       │   ├── MenuOverlay.vue          # 菜单覆盖层
│       │   ├── SaveManager.vue          # 🆕 异步存取档
│       │   ├── ImplantReplaceModal.vue  # 义体替换弹窗
│       │   ├── BadEndScreen.vue         # Bad End 画面
│       │   ├── HumanGlitch.vue          # 人性不稳 glitch 特效
│       │   └── MessageLog.vue           # 浮动历史消息面板
│       └── ui/                          # 通用 UI
│           ├── HumanityBar.vue          # 人性进度条
│           ├── StatRow.vue              # 属性行
│           └── Modal.vue                # Teleport 弹窗壳
├── tutorial/                            # 分步教程（5 篇）
├── package.json
├── vite.config.js
└── index.html
```

### 统计

```
57+ 源文件 | 6 Stores | 5 Services | 23 组件 | Flask 11 文件 | MySQL 2 表
```

---

## 三、v0.6.0 新增：账户系统 + 数据库存档

### 动机

v0.4.x 存档依赖浏览器 localStorage——切换设备丢失、无法区分多用户。v0.6.0 将存档迁移到 MySQL，引入 Token 账户系统。

### 数据库设计

```sql
-- 自动建库：CREATE DATABASE IF NOT EXISTS cyberpunk
-- 自动建表：Flask db.create_all()

users (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  username   VARCHAR(50)  UNIQUE NOT NULL,
  password   VARCHAR(255) NOT NULL,            -- werkzeug hash
  token      VARCHAR(64)  UNIQUE,             -- Bearer token
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)

saves (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,                  -- FK → users.id
  slot         TINYINT NOT NULL DEFAULT 0,    -- 0~4 槽位
  name         VARCHAR(100) NOT NULL,
  timestamp    BIGINT NOT NULL,
  summary_json TEXT,
  data_json    MEDIUMTEXT NOT NULL,
  UNIQUE KEY uk_user_slot (user_id, slot),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
)
```

### API 新增

| 方法 | 路径 | 认证 | 说明 |
|------|------|------|------|
| POST | `/api/auth/register` | — | 注册 → `{token, user}` |
| POST | `/api/auth/login` | — | 登录 → `{token, user}` |
| POST | `/api/auth/logout` | Bearer | 登出（清 token） |
| GET | `/api/auth/me` | Bearer | 当前用户信息 |
| GET | `/api/saves` | Bearer | 当前用户全部存档摘要 |
| GET | `/api/saves/<slot>` | Bearer | 单槽位完整存档 |
| POST | `/api/saves/<slot>` | Bearer | 保存到槽位 |
| DELETE | `/api/saves/<slot>` | Bearer | 删除槽位存档 |

### 前端变更

| 文件 | 变更 |
|------|------|
| `authStore.js` | 🆕 登录/注册/登出 + token 持久化到 localStorage |
| `LoginPage.vue` | 🆕 赛博朋克风格登录/注册页 |
| `saveService.js` | ✏️ localStorage → fetch `/api/saves`，全部 async |
| `router/index.js` | ✏️ `/login` 路由 + `requiresAuth` 全局守卫 |
| `HomePage.vue` | ✏️ 显示 `👤 用户名` + `退出` 按钮 |
| 5 个 Store | ✏️ 移除 `persist: true`（存档由后端管理） |
| `SaveManager.vue` | ✏️ 全部改为 async/await |

---

## 四、v0.5.1 变更：Express → Flask 后端迁移

v0.5.0 的 Express 后端（6 个 JS 文件）被完全替换为 Flask 实现（11 个 Python 文件）。API 合约零变化，前端无感知。

| 文件 | Express (JS) | → | Flask (Python) |
|------|-------------|---|---------------|
| 入口 | `server/index.js` | → | `server/app.py` |
| 路由 | `server/routes/turn.js` | → | `server/routes/turn.py` |
| API 客户端 | `server/services/deepseek.js` | → | `server/services/deepseek.py` |
| 叙事 Prompt | `server/prompts/narrative.js` | → | `server/prompts/narrative.py` |
| 提取 Prompt | `server/prompts/extraction.js` | → | `server/prompts/extraction.py` |
| 标记合并 | `server/utils/merge.js` | → | `server/utils/merge.py` |
| 标记解析 | `src/services/promptBuilder.js` | → | `server/utils/parser.py` |

**关键改进：**
- `parser.py` 完整移植 19 种标记正则，不再跨目录引用前端文件
- Prompt 从 JS 模板字面量 → Python f-string
- `fetch()` → `httpx.AsyncClient`
- `package.json` server script → `python server/app.py`

---

## 五、AI 通信架构：两次调用流水线

```
POST /api/turn { messages, gameState }
  │
  ├─ 调用 1：叙事生成
  │   build_narrative_prompt(gameState)
  │   deepseek.chat(messages, prompt, temp=0.8, max_tokens=2048)
  │   职责：写赛博朋克故事。不管标记。
  │
  ├─ 调用 2：结构化提取
  │   build_extraction_prompt(narrativeText, gameState)
  │   deepseek.chat([], prompt, temp=0.3, max_tokens=1024)
  │   职责：从叙事中提取全部游戏标记
  │
  ├─ merge_and_fallback(narrativeText, extractionText)
  │   调用 2 标记为主 + 调用 1 补充去重 + 智能兜底
  │
  └─ { narrative, annotations }
```

### 19 种 AI 标记

| 标记 | 作用 |
|------|------|
| `【选项：行动1\|行动2\|行动3】` | 选项面板 |
| `【检定：属性 DC难度】` | 触发 DiceRoller |
| `【获得义体：名称\|槽位\|人性\|效果\|来源\|...】` | 新义体入仓 |
| `【人性变动：±数值】` | 人性条更新 |
| `【获得物品：名称\|类型\|描述】` | 物品入包 |
| `【信用点：±数值】` | 货币变动 |
| `【声望：±数值】` | 声望变动 |
| `【世界词条：词条名\|描述】` | 写入世界日志 |
| `【地点：名称\|描述\|状态\|区域】` | 地点管理 |
| `【章节目标：目标描述】` / `【章节完成】` | 章节推进 |
| `【敌人：名称\|HP\|AC\|伤害\|距离】` / `【战斗结束】` | 战斗管理 |
| `【NPC：名称\|身份\|位置\|印象】` / `【NPC关系：...】` | NPC 管理 |
| `【在场NPC：名称\|身份\|去向】` | NpcBar 更新 |
| `【场景：名称\|氛围描述】` | 场景切换 |
| `【属性成长：属性\|±数值\|原因】` | 永久属性提升 |
| `【深潜：难度\|轮次\|奖励】` / `【深潜结束】` | 黑客子模式 |

---

## 六、玩法系统清单

| 系统 | 核心规则 | 状态 |
|------|----------|------|
| **属性** | 4 属性（反射/肉体/技术/街头），初始全 2，自由 2 点，上限 5。d20 + 属性 vs DC | ✅ |
| **义体** | 8 槽位容量制。小(1)/大(2)/传奇(3)。主动/被动。替换/卸载 | ✅ |
| **人性** | 0-100。4 级：正常(≥80)/疏离(50-79)/不稳(1-49)/赛博精神病(≤0) | ✅ |
| **战斗** | 攻击(d20+反射 vs AC)/防御(护甲+2)/逃跑。距离博弈（近战/远程） | ✅ |
| **深潜** | tech 检定多轮对抗 ICE | ✅ |
| **创伤** | 倒地被救 → 随机永久创伤，扣属性上限 | ✅ |
| **物品** | 消耗品/武器/钥匙/杂物 | ✅ |
| **存档** | 5 槽位 + 数据库持久化 + 多账户隔离 | ✅ v0.6.0 |
| **账户** | 注册/登录/登出。Token 认证。存档绑定用户 | ✅ v0.6.0 |
| **世界** | 地点按区域过滤 + 场景切换 + NPC 关系值 + 世界词条 | ✅ |
| **章节** | 章节目标 + 完成判定。主线 3 章「债」「饵」「刃」 | ✅ |

---

## 七、主线剧情 — 「铬之心」

| 项目 | 内容 |
|------|------|
| 城市 | 新檀香山（Neo-Honolulu） |
| 企业 | 织田重工（义体）/ 天堂数据（信息）/ 珊瑚集团（能源） |
| 时代 | 2089 年 |
| 出身 | 街头小子 / 公司狗 / 流浪者 / 拾荒黑客 |
| 结构 | 3 章，约 40-60 轮 |

### 核心 NPC

| 角色 | 阵营 | 身份 |
|------|------|------|
| **零** | 逃亡者 | 铬之心第 19 号实验体，唯一存活。神经接口永久打开 |
| **燐** | 织田重工 | 第 23 号实验体，战斗特工「防火线」。零的镜像 |
| **女王** | 旧城区 | 前天堂数据首席义体架构师。零的创造者和叛逃帮凶 |
| **镜** | 天堂数据 | 执行董事 |
| **织田铁也** | 织田重工 | CEO |

### 四条结局

| 结局 | 路线 | 玩家选择 |
|------|------|----------|
| **A「铬之交易」** | 天堂数据 | 交出零的接口数据 |
| **B-1「烬灭」** | 织田 + 拒绝帮燐 | 数据交铁也，燐沉默服从 |
| **B-2「烬燃」** | 织田 + 帮助燐 | 燐叛变销毁备份，失去一切回到旧城区 |
| **C「锈与血」** | 拒绝企业 | 零毁掉自己的接口，暴乱开始 |

---

## 八、版本历史

| 版本 | 日期 | 核心变更 |
|------|------|----------|
| v0.1.0 | 2026-06-09 | 项目骨架：5 Stores + 5 Services + 基础 UI。mock AI |
| v0.2.0 | 2026-06-09 | 真实 AI 接入（DeepSeek via proxy）+ 战斗 + 存档 |
| v0.3.0 | 2026-06-10 | 深潜 + NPC 标记 + 属性成长 + 义体替换 + Bad End |
| v0.4.0 | 2026-06-10 | 设计深化（燐/4结局/创伤上限/战斗距离）+ ADV 布局重构 |
| v0.4.1 | 2026-06-10 | 两次调用架构（叙事+提取分离）+ 智能兜底 + 开局背景 |
| v0.5.0 | 2026-06-10 | 后端化：AI 调用从前端移至 Express 后端 |
| v0.5.1 | 2026-06-11 | Express → Flask：全部 JS 后端重写为 Python |
| **v0.6.0** | **2026-06-11** | **账户系统 + MySQL 存档：Token 认证、多账户隔离** |

---

## 九、配置与环境

### `server/.env`

```env
DEEPSEEK_KEY=sk-***          # DeepSeek API Key
PORT=3001                    # Flask 端口
DB_USER=root                 # MySQL 用户
DB_PASS=***                  # MySQL 密码
DB_HOST=localhost
DB_PORT=3306
DB_NAME=cyberpunk
SECRET_KEY=***               # Flask session secret
```

### 依赖

**Python（Flask 后端）：**
```
flask, flask-cors, flask-sqlalchemy
python-dotenv, pymysql, httpx, asgiref
```

**Node（Vue 前端）：**
```
vue, pinia, vue-router, vite, sass
```

---

## 十、设计文档索引

| 文档 | 用途 |
|------|------|
| `DESIGN.md` | 游戏设计：世界观/属性/义体/人性/创伤/距离/AI 铁律 |
| `RULEBOOK.md` | 规则速查：所有系统具体数值和公式 |
| `MAIN_STORY.md` | 完整主线剧情 + NPC 档案 + 4 结局 |
| `ARCHITECTURE.md` | 架构设计决策：分层/标记系统/组件通信 |
| `BUILD.md` | 施工路线：从零搭建的每一步 |
| `CHANGELOG.md` | 版本记录（v0.1.0 ~ v0.6.0） |
| `v0.4.0-plan.md` | v0.4.0 实施方案 |
| `v0.4.1-plan.md` | v0.4.1 实施方案 |
| `v0.5.0-plan.md` | v0.5.0 后端化方案 |
| `v0.5.1-plan.md` | v0.5.1 Flask 迁移方案 |
| `v0.6.0-plan.md` | v0.6.0 账户系统方案 |
| `tutorial/` | 分步教程（5 篇 Markdown） |

---

## 十一、贡献指南

### 后端（Flask）

- **路由**：Blueprint 注册在 `app.py`，认证用 `@require_auth` 装饰器
- **模型**：`models.py` 中定义，首次启动 `db.create_all()` 自动建表
- **Prompt**：`prompts/` 目录，纯函数 `def build_xxx_prompt(gs: dict) -> str`
- **.env**：API Key 和数据库凭据，已在 `.gitignore`

### 前端（Vue）

- **Store**：Composition API setup function，v0.6.0 起**不再**自动 `persist`
- **Service**：纯函数，不 import Store 或 Vue API
- **组件**：`<script setup>` + SCSS scoped
- **认证**：`authStore.authHeaders()` 获取带 token 的 headers
- **存档**：`saveService.js` 全部 async，操作前确保已登录

### 新增 API 端点

1. `server/routes/` 创建 Blueprint
2. `server/app.py` `register_blueprint()`
3. 前端 service 对应 fetch 函数
4. 需要认证 → 用 `@require_auth`，前端传 `authStore.authHeaders()`

### 新增标记

1. `server/utils/parser.py` — `parse_dm_annotations()` 加正则
2. `src/stores/chatStore.js` — `applyAnnotationSideEffects()` 加 case
3. 对应 Store 加响应逻辑

---

## 十二、已知问题

| # | 问题 | 严重度 | 方向 |
|---|------|--------|------|
| 1 | 未存档退出丢失进度（Store 不再 persist） | 中 | 自动存档或退出前提醒 |
| 2 | 人性不稳自动检定未实现 | 中 | chatStore 检测 humanityLevel 注入检定标记 |
| 3 | 提取 Prompt 偏长（~90行/次） | 低 | 按 phase 动态拼接 |
| 4 | Token 无过期时间 | 低 | 短期可接受，后续加 JWT |
| 5 | 音效/氛围系统 | 远期 | HTML5 Audio API |
| 6 | 流式输出 | 远期 | SSE / WebSocket |

---

## 十三、下一步

| 优先级 | 内容 |
|--------|------|
| 🔴 高 | 游玩测试：验证账户系统全流程（注册→登录→游戏→存档→登出→换号→读档） |
| 🟡 中 | 退出前自动存档或提醒 |
| 🟡 中 | 人性不稳自动检定 |
| 🟡 中 | 旧 localStorage 存档迁移工具 |
| 🟢 低 | Token 过期机制 |
| 🟢 低 | 提取 Prompt 精简 |
| 🔵 远期 | 流式输出 / 音效 |
