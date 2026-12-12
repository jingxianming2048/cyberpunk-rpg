# 版本记录

> 赛博朋克 · 文字跑团 | 2026-06-11

---

## v0.6.0 — 账户系统 + 数据库存档（方案审查中）

### 动机

- 存档从浏览器 localStorage 迁移到 MySQL，解决切换设备/浏览器丢失问题
- 多账户支持：不同用户独立存档，切换账户不混淆

### 数据库

- **MySQL** `root@localhost:3306/cyberpunk`
- **`users`** 表：id, username, password_hash, token, created_at
- **`saves`** 表：id, user_id, slot, name, timestamp, summary_json, data_json
- `user_id + slot` 联合唯一键 — 每用户每槽位一个存档

### API 新增

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/register` | 注册 → 返回 token |
| POST | `/api/auth/login` | 登录 → 返回 token |
| POST | `/api/auth/logout` | 登出（清 token） |
| GET | `/api/auth/me` | 当前用户信息 |
| GET | `/api/saves` | 获取全部存档摘要 |
| GET | `/api/saves/<slot>` | 获取单个存档 |
| POST | `/api/saves/<slot>` | 保存到槽位 |
| DELETE | `/api/saves/<slot>` | 删除槽位存档 |

认证方式：`Authorization: Bearer <token>`

### 前端新增/修改

- 🆕 `authStore.js` — 登录状态管理
- 🆕 `LoginPage.vue` — 登录/注册页面
- ✏️ `saveService.js` — localStorage → fetch API
- ✏️ `router/index.js` — 路由守卫（未登录 → /login）
- ✏️ `HomePage.vue` — 显示用户名 + 退出按钮
- ✏️ 5 个 Store 移除 `persist: true`

### Flask 新增依赖

- `pymysql` — MySQL 驱动
- `flask-sqlalchemy` — ORM

---

## v0.5.1 — Express → Flask 后端迁移（2026-06-11）

### 架构变更

- **Express → Flask**：整个 `server/` 目录从 Node.js 重写为 Python
  - `server/app.py` — Flask 入口（CORS + 蓝图注册）
  - `server/auth.py` — 认证装饰器 + Blueprint
  - `server/routes/turn.py` — `POST /api/turn`（async def）
  - `server/services/deepseek.py` — httpx 异步客户端
  - `server/prompts/narrative.py` — f-string 叙事 Prompt
  - `server/prompts/extraction.py` — f-string 提取 Prompt
  - `server/utils/parser.py` — `parse_dm_annotations()`（从 `promptBuilder.js` 移植，19 种标记）
  - `server/utils/merge.py` — 标记合并 + 兜底
- **删除**：`server/` 下全部 6 个 `.js` 文件
- **`promptBuilder.js` 精简**：仅保留 `parseDMAnnotations`（前端仍用）
- **`package.json`**：server script → `python server/app.py`
- **API 合约完全不变**：前端零改动

---

## v0.5.0 — 后端化（2026-06-10）

### 架构变更

- **后端迁移**：AI 调用逻辑从前端移至 Express 后端
  - `server/index.js` — Express 入口（CORS + morgan + 健康检查）
  - `server/routes/turn.js` — `POST /api/turn` 统一端点
  - `server/services/deepseek.js` — DeepSeek API 客户端
  - `server/prompts/narrative.js` — 叙事 Prompt（从前端 `promptBuilder.js` 迁移）
  - `server/prompts/extraction.js` — 提取 Prompt（从前端迁移）
  - `server/utils/merge.js` — 标记合并 + 智能兜底（从前端 `chatStore.js` 迁移）
  - `server/.env` — API Key 管理（gitignore）
- **前端精简**
  - `aiService.js`：80 行 → 15 行（`postTurn()` 单函数）
  - `chatStore.js`：gzip 7.44 kB → 3.62 kB
  - `promptBuilder.js`：仅保留 `parseDMAnnotations`
- **删除**：`proxy.js`（由 `server/` 替代）
- **启动**：`npm run server`（后端）+ `npm run dev`（前端）

---

## v0.4.1 — 两次调用架构（2026-06-10）

### AI 通信

- **两次调用流水线**：叙事生成 + 结构化提取，职责分离
  - 调用 1：`sendToDM()` — 纯创作，温度 0.8，不管标记
  - 调用 2：`extractStructuredData()` — 专项提取，温度 0.3，只输出标记
- **智能兜底**：`buildContextFallback()` — 9 组关键词映射，从叙事文本提取上下文生成选项（不再随机通用池）

### 新功能

- **开局背景覆盖层**：首条叙事前显示全屏背景介绍（城市名 + 年代 + 出身叙述 + 「▸ 开始」按钮）
- **义体仓快捷入口**：footer `⚙️ 已用/总量` 按钮，点击直接打开 MenuOverlay 义体面板
- **MessageLog 可展开**：默认定点右下角，点击展开为全高侧栏（320px，13px 字体，时间戳）

### 修复

- 在场 NPC 标记遗漏 → 调用 2 保障
- AI 不给选项 → 调用 2 强制 + 智能兜底
- 地点未同步 → 调用 2 提取
- System Prompt 身份错误（AI 被要求扮演「燐」）→ 修正为 NPC 档案格式

---

## v0.4.0 — 设计深化 + 交互打磨（2026-06-10）

### 设计

- **新角色「燐」**（Rin）：织田重工战斗特工，第 23 号实验体，零的镜像。弟弟「光」
- **结局拆分**：原结局 B → B-1「烬灭」+ B-2「烬燃」🆕（燐叛变销毁备份路线）
- **创伤系统重写**：扣属性值 → 扣属性上限（`attributeCaps`）
- **战斗距离系统**：`【敌人】` 加距离字段（近战/远程）。拉近距离需反射 DC12 检定
- **人性恢复保障**：每章至少一次有意义的恢复机会
- **债务升级机制**：7 天逐级加压（催债 → 骚扰 → 悬赏 → 清道夫）
- **AI 铁律**：绝不替玩家做决定

### 交互

- **ADV 布局重构**：SceneView + LocationBar + NpcBar + MessageBox + ChoicePanel + InputPanel
- **地点状态门控**：战斗/深潜/NPC 对话中禁用地点跳转
- **NPC 可点击栏**：`NpcBar` 显示在场 NPC，点击对话
- **选项/叙事分离**：选项区固定高度横向排列，叙事区独立滚动
- **历史浮动面板**：`MessageLog` 右下角半透明
- **地点按区域过滤**：`【地点】` 加 zone 字段

### 修复

- `gameStore` / `worldStore` 职责重叠清理（移除 gameStore 的 world/logEntries）
- `CombatPanel` 拉近距离绕过检定 → 改为 DiceRoller 判定

---

## v0.3.0 — 玩法完善（2026-06-09 ~ 10）

### 系统

- **深潜系统**：`NetrunPanel`，tech 多轮对抗 ICE
- **NPC 标记**：`【NPC】【在场NPC】【NPC关系】` 三种标记
- **属性成长**：`【属性成长】` 标记，每章最多 1 次
- **义体替换**：`ImplantReplaceModal` 弹窗选择卸载
- **创伤系统**：倒地被救 → 随机永久创伤
- **章节系统**：`【章节目标】【章节完成】` 标记
- **Bad End**：`BadEndScreen` + 检查点回溯
- **人性特效**：`HumanGlitch` scanline/glitch 动画

### UI

- `MenuOverlay` 菜单覆盖层（角色/义体/物品/NPC/词条/存档 6 面板）
- `SaveManager` 5 槽位存档管理
- `MessageBox` 替代 ChatPanel
- `LocationBar` 替代 MapPanel

---

## v0.2.0 — AI 接入 + 战斗（2026-06-09）

- **真实 AI 接入**：DeepSeek API 经 `proxy.js` 代理
- **战斗系统**：`CombatPanel`（攻击/防御/逃跑）+ `combatService`（d20+反射 vs AC）
- **存档系统**：`saveService` 5 槽位独立存档

---

## v0.1.0 — 项目骨架（2026-06-09）

- Vite + Vue 3 + Pinia + Vue Router 项目初始化
- 5 个 Store：gameStore / characterStore / implantStore / chatStore / worldStore
- 5 个 Service：aiService(mock) / diceService / promptBuilder / combatService / saveService
- 3 个页面：HomePage / SetupWizard / GameBoard（三栏布局）
- 11 种 AI 标记：检定 / 义体 / 人性 / 物品 / 信用点 / 声望 / 世界词条 / 地点 / 章节目标 / 敌人 / 战斗结束
- 赛博朋克色板 + 全局样式
- 构建：80 modules, 0 errors

---

## 当前项目文档

| 文档 | 版本 | 用途 |
|------|------|------|
| `DESIGN.md` | v1.1 | 游戏设计 |
| `RULEBOOK.md` | v1.1 | 规则速查 |
| `MAIN_STORY.md` | v1.1 | 主线剧情 + NPC 档案 + 结局 |
| `ARCHITECTURE.md` | v1.0 | 架构设计决策 |
| `RELEASE_v0.4.1.md` | v0.4.1 | 版本报告（面向多人协作） |
| `v0.4.0-plan.md` | — | v0.4.0 实施方案 |
| `v0.4.1-plan.md` | — | v0.4.1 实施方案 |
| `v0.5.0-plan.md` | — | v0.5.0 后端化方案 |
| `v0.5.1-plan.md` | — | v0.5.1 Flask 迁移方案 |
| `v0.6.0-plan.md` | — | v0.6.0 账户系统方案 |
| `CHANGELOG.md` | 本文件 | 版本记录 |
