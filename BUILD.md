# 施工路线 · 赛博朋克文字跑团

> 从零到能跑起来的每一步。按顺序做，做完一步打勾。

---

## Phase 0 — 环境准备

- [ ] Vite + Vue 3 + TS 项目已创建
- [ ] 安装依赖：`npm install pinia pinia-plugin-persistedstate vue-router@4`
- [ ] 安装 Sass：`npm install -D sass`
- [ ] `vite.config.ts` 配好 `@` 别名指向 `src/`
- [ ] 删掉 Vite 模板自带的无用文件（HelloWorld、默认样式等）

---

## Phase 1 — 类型定义

> **这是地基。** 后面所有代码都引用这些类型，先写对。

**文件：`src/types/game.ts`**

参考 `DESIGN.md` + `architecture.html` 的类型清单，写出以下 interface：

| 类型 | 核心字段 |
|------|----------|
| `Attributes` | reflex / body / tech / street (number) |
| `Implant` | id, name, type, slots, humanityCost, effects, origin, flaw, upgradeHint |
| `Character` | name, background, attributes, humanity, maxHumanity, implants[], credits, streetCred |
| `ChatMessage` | id, role, content, rawContent, annotations[], timestamp |
| `DMAnnotation` | 联合类型：check / implant / humanity_change / item |
| `WorldSetting` | cityName, district, background, debt, era, extraNotes |
| `GameItem` | id, name, type, description, quantity, origin |
| `AIConfig` | provider, apiKey?, model?, endpoint? |

**要点：**
- `AttributeKey = keyof Attributes` — 之后检定用
- `DMAnnotation` 用 discriminated union（`type: 'check' | 'implant' | ...`）
- `Implant.slots` 是占用槽位数（1~3），不是数组索引

---

## Phase 2 — 色板 + 全局样式

> **先定视觉基调。** 后面写组件时才不用反复调颜色。

**文件：`src/styles/variables.scss`**

参考 `architecture.html` 或之前 SCAFFOLD.md 里的赛博朋克色板：
- 霓虹色系：cyan / magenta / yellow / red / green
- 暗底色系：bg-dark / bg-panel / bg-card / bg-input
- 文字色系：primary / secondary / dim
- 字体：JetBrains Mono（mono）+ Noto Sans SC（正文）

**文件：`src/styles/global.scss`**

```scss
@use 'variables' as *;  // 所有组件都可以 @use
```

- reset 样式
- body 背景 `$bg-dark`，文字 `$text-primary`
- 滚动条细条暗色
- `#app { height: 100% }` — 全屏布局的前提

---

## Phase 3 — Pinia Stores

> **状态层。** 先写 Store，组件才能有数据源。

### 3.1 `src/stores/gameStore.ts`

```ts
defineStore('game', () => {
  // state: phase, turn, world, logEntries
  // action: setWorld(setting), advanceTurn(), addLogEntry()
})
// persist: true
```

**最小实现：** 只要 `phase` 和 `turn` 两个字段就能驱动路由和 UI。

### 3.2 `src/stores/characterStore.ts`

```ts
defineStore('character', () => {
  // state: character (完整 Character 对象，初始属性全 2，人性 100)
  // getter: humanityLevel ('normal'|'detached'|'unstable'|'psycho')
  // getter: getCheckBonus(attr) → 属性值 + 义体加成
  // action: initCharacter(name, bg), applyImplant(), removeImplant(), changeHumanity()
})
```

**关键逻辑：**
- `humanityLevel` 用 computed 判断人性区间
- `getCheckBonus` 扫描 implants 数组的 effects 字段，正则匹配属性名+数字

### 3.3 `src/stores/implantStore.ts`

```ts
defineStore('implant', () => {
  // state: implants[], maxSlots=8
  // getter: usedSlots, freeSlots, isFull
  // action: addImplant() — 超上限返回 { blocked: true, needed }
  // action: removeImplant(), upgradeImplant()
})
```

**和 characterStore 的关系：** `addImplant` 只管理义体列表；扣人性由调用方（通常是 chatStore 的标记处理）同时调 characterStore.applyImplant()。

### 3.4 `src/stores/chatStore.ts`

```ts
defineStore('chat', () => {
  // state: messages[], isLoading
  // action: sendMessage(text) — 这是核心
  //   → add player message → call aiService → parseAnnotations → add DM message
  // action: dmResponds(raw) — 解析标记 + 触发副作用
  // action: clearHistory()
})
```

**这是最复杂的 Store。** `sendMessage` 里：
1. `playerSays(text)` — 往 messages 推一条 role='player'
2. `isLoading = true`
3. `await sendToDM(context)` — 调 aiService
4. `parseDMAnnotations(raw)` — 正则提取标记
5. 遍历 annotations，该触发骰子的触发、该加入义体的加入、该扣人性的扣
6. `addMessage('dm', cleanContent, annotations)` — 推 DM 消息
7. `isLoading = false`

### 3.5 `src/stores/worldStore.ts`

```ts
defineStore('world', () => {
  // 最简单的一个
  // state: world (WorldSetting | null), logEntries[]
  // action: setWorld(s), addLogEntry()
})
```

---

## Phase 4 — 服务层

> **纯逻辑，不依赖 Vue。** 可以直接写单元测试。

### 4.1 `src/services/diceService.ts`

```ts
roll(dice: string): { result, details[] }
// 支持 "d20" "2d6" "d100"

check(attrValue, dc, diceType='d20'): { rolled, total, success }
// d20 + 属性 vs DC，返回是否成功
```

### 4.2 `src/services/promptBuilder.ts`

```ts
parseDMAnnotations(raw: string): DMAnnotation[]
// 正则匹配：
//   【检定：属性 DC难度】
//   【获得义体：名称|槽位|人性消耗|效果|来源】
//   【人性变动：±数值】
//   【获得物品：名称|类型|描述】

buildSystemPrompt(world, character): string
// 拼接 System Prompt 模板
```

**先实现 parse，再实现 build。** parse 是 chatStore 的依赖；build 是 AI 调用的依赖。

### 4.3 `src/services/aiService.ts`

```ts
sendToDM(messages[], config?): Promise<string>
```

**Phase 1 用 mock：** 写 3-5 条带回不同标记的示例回复，随机返回。目的是测试 UI 的标记解析链路。

```ts
const MOCK = [
  '包含【检定：反射 DC14】的回复',
  '包含【获得义体：合成义眼|1|-5|...】的回复',
  '包含【人性变动：-8】的回复',
]
```

每条 mock 回复里至少含一种标记，确保 UI 四种标记都能测到。

---

## Phase 5 — 路由

**文件：`src/router/index.ts`**

三个路由：

| 路径 | 组件 | 逻辑 |
|------|------|------|
| `/` | redirect | 根据 gameStore.phase 跳到 /setup 或 /game |
| `/setup` | SetupWizard | 开局配置 |
| `/game` | GameBoard | 主游戏 |

都用 `() => import(...)` 懒加载。

---

## Phase 6 — UI 小组件

> **先做叶子组件，再做容器。** 自底向上。

### 6.1 `src/components/ui/HumanityBar.vue`

- Props：无（直接读 characterStore）
- 显示：人性条（进度条 + 百分比 + 状态文字）
- 颜色：≥80 绿 / ≥50 黄 / <50 红
- CSS transition 做人性变动动画

### 6.2 `src/components/ui/StatRow.vue`

- Props：`label, value, icon`
- 显示：图标 + 属性名 + 数值 + 5格条形指示器

### 6.3 `src/components/ui/Modal.vue`

- Props：`visible` / Emit：`close`
- Teleport 到 body，半透明遮罩 + 居中内容区

---

## Phase 7 — 页面组件

### 7.1 `src/components/setup/SetupWizard.vue`

- 5 个输入项：城市、区域、年代、出身（下拉）、负债
- 点击"进入城市"→ `gameStore.setWorld()` + `characterStore.initCharacter()` + `router.push('/game')`
- 纯表单，不复杂

### 7.2 `src/components/game/GameBoard.vue`

- CSS Grid 三列：`260px 1fr 280px`
- 左：CharacterSheet
- 中：顶部 bar（城市名+轮次）+ ChatPanel + InputPanel
- 右：ImplantSlot
- 叠加：DiceRoller（条件渲染）

### 7.3 `src/components/game/CharacterSheet.vue`

- 读 characterStore
- 渲染：角色名 + 出身 + HumanityBar + 4 个 StatRow + 声望 + 余额

### 7.4 `src/components/game/ChatPanel.vue`

- 读 chatStore.messages
- 渲染消息列表：role 决定颜色（蓝=玩家、紫=DM、黄=系统）
- `watch(messages.length)` → 自动滚到底
- 空状态："▲ 系统在线 — 输入你的行动开始游戏"
- loading 状态：闪烁光标 + "AI DM 思考中…"

### 7.5 `src/components/game/InputPanel.vue`

- v-model 输入框
- Enter 提交 / 按钮提交
- loading 时 disabled

### 7.6 `src/components/game/ImplantSlot.vue`

- 读 implantStore
- 8 格竖排列表
- 已装义体：显示名称、槽位数、人性消耗
- 空槽：暗色虚线框"空槽位"

### 7.7 `src/components/game/DiceRoller.vue`

- 读 chatStore — `watch` 最新 DM 消息的 annotations
- 检测到 `type === 'check'` → 弹 Modal
- 骰子动画（1.2s 延迟 → 显示结果）
- 结果：d20 面数 + 属性加值 + 总结果 + 成功/失败

---

## Phase 8 — 入口 + 根组件

### 8.1 `src/main.ts`

```ts
createApp → createPinia + piniaPluginPersistedstate → use(router) → mount
```

- `@/styles/global.scss` 在这里 import

### 8.2 `src/App.vue`

```vue
<template>
  <div class="app-shell">
    <RouterView />
  </div>
</template>
```

`.app-shell { height: 100% }` — 全屏布局的基础。

---

## Phase 9 — 连线测试

按这个顺序手动验证：

1. `npm run dev` → 页面加载，自动跳 /setup
2. 填表 → 进入游戏 → 看到三栏布局 + 属性面板 + 空义体仓 + 空对话区
3. 输入文字回车 → player 消息出现在对话区
4. mock AI 返回 → DM 消息出现
5. 如果 mock 含 `【检定：反射 DC14】` → DiceRoller 弹窗 + 骰子动画 + 结果
6. 如果 mock 含 `【获得义体：...】` → 义体仓新增一项 + 人性条下降
7. 刷新页面 → 状态保持（persist 生效）

---

## 你需要的文件清单（按顺序创建）

```
src/types/game.ts              ← 先写
src/styles/variables.scss      ← 然后是视觉
src/styles/global.scss
src/stores/gameStore.ts        ← 然后是状态
src/stores/characterStore.ts
src/stores/implantStore.ts
src/stores/chatStore.ts
src/stores/worldStore.ts
src/services/diceService.ts    ← 然后是逻辑
src/services/promptBuilder.ts
src/services/aiService.ts
src/router/index.ts            ← 然后是路由
src/components/ui/HumanityBar.vue   ← 然后是 UI
src/components/ui/StatRow.vue
src/components/ui/Modal.vue
src/components/setup/SetupWizard.vue
src/components/game/GameBoard.vue
src/components/game/CharacterSheet.vue
src/components/game/ChatPanel.vue
src/components/game/InputPanel.vue
src/components/game/ImplantSlot.vue
src/components/game/DiceRoller.vue
src/main.ts                    ← 最后组装
src/App.vue
```

---

## 几个关键提醒

- **标记格式统一**：`【检定：属性 DC难度】` 的解析正则在 `promptBuilder.ts` 里，chatStore 和 DiceRoller 都用同一个
- **义体入仓时**：implantStore.add() 检查槽位 → characterStore.apply() 扣人性 → 两边都要调
- **mock 阶段**：aiService 返回的 mock 必须包含标记，不然 UI 链路测不全
- **persist 插件**：所有 Store 统一 `persist: true`，已经在 main.ts createPinia 时注册了插件

---

做完 Phase 9 的连线测试，整个骨架就跑通了。后面再接真 AI、做世界观共创、加音效。有问题随时问。
