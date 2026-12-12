# 赛博朋克文字跑团 — v0.4.1 版本报告

> 状态：可运行 | 构建：✅ 961ms 零错误 | 日期：2026-06-10

---

## 一、项目概述

基于 **Vue 3** 的 AI 驱动赛博朋克文字跑团游戏。AI 担任 DM，玩家通过自由文本推进剧情。义体系统替代传统技能树——每件义体都是故事的一部分。

### 技术栈

| 层 | 技术 |
|----|------|
| 前端 | Vue 3.5 + Pinia 3 + Vue Router 4 |
| 语言 | JavaScript（JSDoc 类型标注） |
| 样式 | SCSS + CSS Variables |
| AI 后端 | DeepSeek API（经本地 proxy.js 代理，Key 不出浏览器） |
| 持久化 | localStorage（Pinia persist plugin 全量持久化） |
| 构建 | Vite 8 |

### 快速启动

```bash
# 终端 1 — AI 代理（Key 由代理层持有，前端无 Key 痕迹）
node proxy.js          # 端口 3001

# 终端 2 — 前端
npm run dev            # Vite 开发服务器
```

---

## 二、项目结构

```
cyberpunk/
├── src/
│   ├── main.js                          # createApp → Pinia + Router → mount
│   ├── App.vue                          # <RouterView />
│   ├── router/index.js                  # / → /setup → /game
│   ├── types/game.ts                    # TypeScript 接口（编辑器智能提示）
│   ├── styles/
│   │   ├── variables.scss               # 赛博朋克色板 + 字体
│   │   └── global.scss                  # reset + 滚动条 + selection
│   ├── stores/                          # ── 状态层 ──
│   │   ├── gameStore.js                 # phase / turn / combat / netrun
│   │   ├── characterStore.js            # 属性 / 人性 / HP / 义体 / 物品 / 创伤
│   │   ├── implantStore.js              # 义体列表 / 槽位管理 / 激活
│   │   ├── chatStore.js                 # 消息 / 两次调用流水线 / 标记副作用 / 智能兜底
│   │   └── worldStore.js                # 世界设定 / 地点 / NPC / 场景 / 词条
│   ├── services/                        # ── 服务层（纯函数，无 Vue 依赖）──
│   │   ├── aiService.js                 # sendToDM（叙事） + extractStructuredData（提取）
│   │   ├── diceService.js               # d20/d100/多骰 + 检定判定
│   │   ├── promptBuilder.js             # 18 种标记解析 + 叙事Prompt + 提取Prompt
│   │   ├── combatService.js             # 攻击检定 + 距离系统 + 伤害计算
│   │   └── saveService.js               # 5 槽位独立存档
│   └── components/                      # ── 视图层 ──
│       ├── home/HomePage.vue            # 首页（网格 + 扫描线）
│       ├── setup/SetupWizard.vue        # 角色创建 + 属性分配 + 开场背景
│       ├── game/                        # 游戏核心组件
│       │   ├── GameBoard.vue            # ADV 布局容器 + 义体快捷入口
│       │   ├── SceneView.vue            # 场景名 + 氛围（扫描线/霓虹光）
│       │   ├── LocationBar.vue          # 可探索地点（状态门控 + 区域过滤）
│       │   ├── NpcBar.vue               # 在场 NPC 可点击栏
│       │   ├── MessageBox.vue           # 叙事滚动区
│       │   ├── ChoicePanel.vue          # 选项区（固定高度 + 横向 + 门控）
│       │   ├── InputPanel.vue           # 自由文本输入
│       │   ├── CombatPanel.vue          # 战斗面板（攻击/防御/拉近距离/逃跑）
│       │   ├── NetrunPanel.vue          # 深潜面板
│       │   ├── DiceRoller.vue           # 骰子弹窗
│       │   ├── MenuOverlay.vue          # 菜单覆盖层（角色/义体/物品/NPC/词条/存档）
│       │   ├── SaveManager.vue          # 5 槽位存档管理
│       │   ├── ImplantReplaceModal.vue  # 义体替换弹窗
│       │   ├── BadEndScreen.vue         # Bad End 画面（检查点回溯/读档/返回）
│       │   ├── HumanGlitch.vue          # 人性不稳 glitch 特效
│       │   └── MessageLog.vue           # 浮动历史消息面板
│       └── ui/                          # 通用 UI
│           ├── HumanityBar.vue          # 人性进度条
│           ├── StatRow.vue              # 属性行
│           └── Modal.vue                # Teleport 弹窗壳
├── proxy.js                             # AI 代理（不打包进前端）
├── package.json
├── vite.config.js
└── index.html
```

### 统计

```
37 个源文件 | 5 Stores | 5 Services | 22 组件 | 构建 961ms 零错误
```

---

## 三、v0.4.1 核心架构：两次调用流水线

### 设计动机

v0.4.0 使用单次 API 调用：要求 AI 同时做好「创意写作」和「格式遵守」。两个任务互相干扰——AI 写爽了叙事就容易忘标记，NPC 标记遗漏、选项缺失、地点不同步等问题频繁出现。

v0.4.1 将这两个职责拆分到两次独立调用。

### 流水线

```
玩家输入 text
  │
  ├─ 调用 1：叙事生成
  │   │  promptBuilder.buildNarrativePrompt()
  │   │  aiService.sendToDM(context, narrativePrompt)
  │   │  温度 0.8 | max_tokens 2048
  │   │  职责：写赛博朋克故事。不管标记。不管格式。
  │   │  输出：纯叙事文本，结尾自然提问
  │   │
  ├─ 调用 2：结构化提取
  │   │  promptBuilder.buildStructuredExtractionPrompt(narrativeText, ...)
  │   │  aiService.extractStructuredData(narrativeText, extractionPrompt)
  │   │  温度 0.3 | max_tokens 1024
  │   │  职责：从叙事中提取全部游戏标记
  │   │  输出：【选项】【在场NPC】【地点】【检定】...
  │   │
  ├─ 合并标记
  │   │  调用 2 标记为主（保证完整）
  │   │  调用 1 标记补充（去重：已存在类型不重复添加）
  │   │
  ├─ 智能兜底（极少触发）
  │   │  buildContextFallback(narrativeText)
  │   │  从叙事中匹配关键词 → 生成上下文选项
  │   │  9 组关键词映射 + 通用 5 组池兜底
  │   │
  └─ 净叙事去标记 → 渲染
```

### 智能兜底关键词映射

| 关键词 | 生成的选项 |
|--------|-----------|
| 诊所/医生/维克多 | 走进诊所 / 向医生求助 / 在门口观察 |
| 酒吧/酒馆/米拉 | 走进酒吧 / 向老板娘打听消息 / 在吧台坐下 |
| 黑市/商人/老陈 | 浏览货物 / 与商人讨价还价 / 打听稀有义体 |
| 巷子/暗处/阴影 | 往深处走 / 原路返回 / 找个角落躲起来 |
| 门/房间/室内 | 推门进入 / 在门口观察 / 绕到侧面 |
| 敌人/安保/无人机 | 继续攻击 / 防御姿态 / 寻找掩护 |
| 伤/血/疼痛 | 检查伤势 / 寻找医疗帮助 / 硬撑着继续 |
| 终端/屏幕/数据 | 继续操作终端 / 下载数据 / 拔线离开 |
| 街道/街头/路面 | 沿街前进 / 观察周围 / 寻找掩护 |

**成本：** 每轮 2 次 API 调用。延迟 ~+1.5~3s。Token 消耗 ~+50%。

---

## 四、v0.4.1 新增功能

### 4.1 开局背景介绍

玩家进入游戏时，首条 DM 叙事之前插入一条 system 消息，根据出身生成世界背景和角色处境的前情提要：

| 出身 | 背景介绍要点 |
|------|-------------|
| 街头小子 | 2089 新檀香山、三家超级企业、七天还 5000 欧、「鱼叉」杰克 |
| 公司狗 | 织田重工中层管理被解雇、欠公司 8000 欧「重新安置费」、合同第 47 页 |
| 流浪者 | 车队被珊瑚集团无人机扫射、三车报废两家人重伤、进城筹 6000 欧 |
| 拾荒黑客 | 天堂数据非法人体实验证据被发现、终端被锁、标记为「数据恐怖分子」 |

### 4.2 义体仓快捷入口

GameBoard footer 新增 `⚙️ 已用/总量` 按钮。点击直接打开 MenuOverlay 并默认选中「义体」面板，无需两步导航。

```
MenuOverlay 新增 initialPanel prop → GameBoard 传入 'implants' → 自动打开对应面板
```

---

## 五、架构设计

### 分层

```
View Layer (Components)      ← 只负责渲染 + 事件转发
State Layer (Pinia Stores)   ← 全局状态 + 业务逻辑
Service Layer (Pure Funcs)   ← 纯逻辑，无 Vue 依赖
Type Layer (TS Interfaces)    ← 编译时契约
```

**依赖方向：上层依赖下层，下层不感知上层。** 不存在反向依赖。

### AI 通信协议

AI DM 通过**中文方括号标记** `【标记：参数...】` 与前端通信。18 种标记完整覆盖：

| 标记 | 作用 |
|------|------|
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
| `【选项：行动1\|行动2\|行动3】` | 选项面板 |
| `【属性成长：属性\|±数值\|原因】` | 永久属性提升 |
| `【深潜：难度\|轮次\|奖励】` / `【深潜结束】` | 黑客子模式 |

### 标记驱动的副作用系统

```
AI 输出 → parseDMAnnotations() 解析 → chatStore.applyAnnotationSideEffects()
→ 遍历 annotations → 分发到对应 Store / 组件
```

---

## 六、玩法系统清单

| 系统 | 核心规则 | 实现状态 |
|------|----------|----------|
| **属性** | 4 属性（反射/肉体/技术/街头），初始全 2，自由 2 点，上限 5。d20 + 属性 vs DC | ✅ |
| **义体** | 8 槽位容量制。小(1)/大(2)/传奇(3)。主动/被动。替换/卸载。⚙️ footer 快捷入口 | ✅ |
| **人性** | 0-100。4 级：正常(≥80)/疏离(50-79)/不稳(20-49)/赛博精神病(≤0)。正常状态隐藏数值 | ✅ |
| **战斗** | 攻击(d20+反射)/防御(护甲+2)/逃跑。敌人自动反击。距离博弈（近战/远程） | ✅ |
| **深潜** | tech 检定多轮对抗 ICE。成功=推进，失败=反馈伤害 | ✅ |
| **创伤** | 倒地被救 → 随机永久创伤，扣属性上限（非当前值） | ✅ |
| **物品** | 消耗品/武器/钥匙/杂物。使用/装备。武器带伤害表达式 | ✅ |
| **存档** | 5 槽位独立存档 + 10 检查点快照 + Bad End 回溯 | ✅ |
| **世界** | 地点按区域过滤 + 场景切换 + NPC 关系值 + 世界词条 | ✅ |
| **章节** | 章节目标 + 完成判定。主线 3 章「债」「饵」「刃」 | ✅ |
| **开局** | 4 出身背景介绍 system 消息 | ✅ v0.4.1 |

---

## 七、主线剧情 — 「铬之心」

### 概要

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
| **织田铁也** | 织田重工 | CEO。笑着兑现承诺——然后备份了数据 |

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
| v0.2.0 | — | 真实 AI 接入（DeepSeek via proxy）+ 战斗系统 + 存档 |
| v0.3.0 | — | 深潜系统 + NPC 标记 + 属性成长 + 义体替换 |
| v0.4.0 | 2026-06-10 | 设计深化（燐/4结局/创伤扣上限/战斗距离）+ 交互打磨（ADV布局/6项改进） |
| v0.4.1 | 2026-06-10 | 两次调用架构（叙事+提取分离）+ 智能兜底 + 开局背景 + 义体快捷入口 |

---

## 九、设计文档索引

| 文档 | 版本 | 用途 |
|------|------|------|
| `DESIGN.md` | v1.1 | 游戏设计：世界观/属性/义体/人性/创伤/距离/世界时钟/AI 铁律 |
| `RULEBOOK.md` | v1.1 | 规则速查：所有系统具体数值和公式 |
| `MAIN_STORY.md` | v1.1 | 完整主线剧情 + NPC 档案 + 4 结局 + AI DM 使用指南 |
| `ARCHITECTURE.md` | v1.0 | 架构设计决策：分层/标记系统/组件通信/持久化 |
| `SCAFFOLD.md` | v1.0 | 项目骨架方案：目录结构/构建顺序 |
| `BUILD.md` | v1.0 | 施工路线：从零搭建到 v0.1.0 的每一步 |
| `CHANGELOG.md` | v0.1.0 | 版本记录（待补写 v0.2.0-v0.4.1） |
| `RELEASE_v0.4.0.md` | — | v0.4.0 版本报告（面向多人协作） |
| `v0.4.0-proposal.md` | — | v0.4.0 原始提案（6 项交互打磨） |
| `v0.4.0-plan.md` | — | v0.4.0 实施方案（Phase A~E，5 阶段） |
| `v0.4.1-plan.md` | — | v0.4.1 实施方案（游玩反馈 5 条 → 已修/未修/方案） |
| `problem.md` / `problem 2.md` / `problem 3.md` | — | 历史游玩反馈 |
| `daiwanc.txt` | — | 早期遗留问题清单 |

---

## 十、已知问题

| # | 问题 | 严重度 | 方向 |
|---|------|--------|------|
| 1 | 提取 Prompt 偏长（~90行/次） | 低 | 按 phase 动态拼接，跳过不相关规则 |
| 2 | 人性不稳自动检定未实现 | 中 | chatStore 检测 humanityLevel 注入检定标记 |
| 3 | CHANGELOG 仅 v0.1.0 | 低 | 补写 v0.2.0→v0.4.1 记录 |
| 4 | 义体仓无网格视觉 UI | 低 | ImplantSlot 8格网格（功能在 MenuOverlay 中有，只缺视觉） |
| 5 | 音效/氛围系统 | 远期 | HTML5 Audio API |
| 6 | 多人联机 | 远期 | 架构层面预留 |

---

## 十一、贡献指南

### 代码规范

- **Store**：Composition API setup function + `persist: true`
- **Service**：纯函数，不 import Store 或 Vue API
- **组件**：`<script setup>` + SCSS scoped
- **标记**：统一 `【标记名：参数...】` 格式，解析在 `promptBuilder.js`
- **副作用**：统一入口 `chatStore.applyAnnotationSideEffects()`

### 新增标记的步骤

1. `promptBuilder.js` — `parseDMAnnotations()` 加正则提取
2. `types/game.ts` — `DMAnnotation` 联合类型加变体
3. `chatStore.js` — `applyAnnotationSideEffects()` switch 加 case
4. 对应的 Store/组件加响应逻辑

### 新增 Store 字段的步骤

1. Store 中定义 `ref()`
2. 如需持久化：已在 `persist: true` 下自动覆盖
3. 如需存档兼容：更新 `saveService.js`
4. 如果有旧存档迁移逻辑：在 `characterStore` 等使用处加 `??` 兜底

### 修改 AI Prompt

1. 叙事 Prompt → `promptBuilder.js` — `buildNarrativePrompt()`
2. 提取 Prompt → `promptBuilder.js` — `buildStructuredExtractionPrompt()`
3. 改动后必须验证两次调用的标记合并链路

---

## 十二、下一步

| 优先级 | 内容 |
|--------|------|
| 🔴 高 | 游玩测试：验证两次调用架构在真实场景中的可靠性（NPC/选项/地点是否不再遗漏） |
| 🟡 中 | 人性不稳自动检定 |
| 🟡 中 | 游玩反馈收集 → v0.5.0 方向 |
| 🟢 低 | 提取 Prompt 精简 |
| 🟢 低 | CHANGELOG 补写 / 义体仓网格 UI |
| 🔵 远期 | 音效 / 多人联机 |
