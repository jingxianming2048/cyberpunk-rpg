# 架构说明 · 赛博朋克文字跑团

> 本文档解释项目架构的**设计决策、代码组织原则、数据流向**。不涉及逐行代码，专注「为什么这样设计」。

---

## 一、架构分层

```
┌─────────────────────────────────────────┐
│  View Layer (Components)                │  ← 只负责渲染 + 事件转发
│  .vue 单文件组件                         │
├─────────────────────────────────────────┤
│  State Layer (Pinia Stores)             │  ← 全局状态 + 业务逻辑
│  Composition API setup stores           │
├─────────────────────────────────────────┤
│  Service Layer (Pure Functions)         │  ← 纯逻辑，无 Vue 依赖
│  dice / prompt / ai                     │
├─────────────────────────────────────────┤
│  Type Layer (TypeScript Interfaces)     │  ← 编译时契约
│  game.ts                                │
└─────────────────────────────────────────┘
```

**依赖方向：上层依赖下层，下层不感知上层。** 组件可以 import Store 和 Service，Store 可以 import Service 和 Type，Service 只 import Type。不存在反向依赖。

这是标准的**单向数据流**架构，和 Vue 官方推荐的模式一致。

---

## 二、Store 设计详解

### 为什么用 Composition API 的 setup store 而不是 Options store？

setup store 通过闭包管理状态，而非 `this`。优势：

1. **类型推断完整**：ref / computed / function 的类型自动推导，不需要额外标注
2. **逻辑复用**：可以从 store 中提取 composable 函数
3. **Tree-shaking**：未使用的 getter 可以被摇掉
4. **心智模型统一**：和组件的 `<script setup>` 写法完全一致

### 为什么拆分 5 个 Store 而非一个巨大的 gameStore？

按**职责边界**拆分，而非按数据结构：

| Store | 职责 | 为什么独立 |
|-------|------|------------|
| `gameStore` | 游戏生命周期（phase, turn） | 被 Router 和多个组件依赖，职责最小 |
| `characterStore` | 角色状态（属性、人性） | 包含 `humanityLevel` 计算逻辑和 `getCheckBonus` 这样的业务规则 |
| `implantStore` | 义体列表 + 槽位管理 | `usedSlots` / `isFull` 的计算逻辑独立于角色 |
| `chatStore` | 消息列表 + AI 交互 | 最复杂的 Store，包含异步流程和副作用触发 |
| `worldStore` | 世界设定 + 词条日志 | 只读为主，变更频率最低 |

关键设计原则：**characterStore 和 implantStore 分离。**

义体列表的增删改查、槽位计算（哪些占用 1 格、哪些 2 格、总容量检测）是纯数据结构操作，不需要感知角色的其他状态。而人性变动、属性检定加成的计算属于角色逻辑。分离后：

```ts
// 两个 Store 通过调用方（chatStore 的 dmResponds）协调
function handleImplantAnnotation(implant: Implant) {
  const result = implantStore.addImplant(implant)
  if (result.blocked) {
    // UI 提示：槽位不足，需要卸载旧义体
    return
  }
  characterStore.applyImplant(implant)  // 扣人性 + 登记
}
```

**调用方负责编排，Store 各管各的。** 这避免了 Store 之间的循环依赖。

### chatStore 的核心流程

`sendMessage` 是这个应用最重要的方法，它是一个异步流水线：

```
InputPanel.enter()
  │
  ▼
chatStore.sendMessage(text)
  │
  ├─ 1. addMessage('player', text)           —— 同步，立即渲染
  │
  ├─ 2. isLoading = true                      —— 锁定输入
  │
  ├─ 3. const reply = await aiService(...)    —— 异步等待 AI
  │       │
  │       └─ Phase 1: mock 实现
  │          Phase 2: fetch() 调真实 API
  │
  ├─ 4. annotations = parseDMAnnotations(reply) —— 同步解析
  │
  ├─ 5. 遍历 annotations，触发副作用：
  │       check       → 设置 currentCheck，DiceRoller 响应式弹出
  │       implant     → implantStore.add() + characterStore.apply()
  │       humanity    → characterStore.changeHumanity()
  │       item        → 背包（后续实现）
  │
  ├─ 6. cleanContent = reply.replace(/【.*?】/g, '')
  │     addMessage('dm', cleanContent, annotations)
  │
  └─ 7. isLoading = false                     —— 解锁输入
```

**设计要点：**
- 步骤 4-5 是**标记驱动的副作用系统**。AI 不需要知道 UI 怎么实现，只需要输出约定格式的标记文本。前端负责解析 + 渲染。
- `annotations` 附在 ChatMessage 上持久化，所以重放历史时不需要重新解析。
- `isLoading` 作为单一锁，防止用户重复提交。

---

## 三、标记系统（Annotation System）

这是整个架构的**通信协议**——AI DM 和前端之间的结构化桥梁。

### 为什么用文本标记而不是 JSON？

1. **AI 友好的格式**：`【检定：反射 DC14】` 比 JSON 更自然，AI 模型更容易在叙事中穿插输出
2. **容错性强**：如果 AI 输出了一个畸形的标记，正则匹配失败不会导致整个消息不可用——只是跳过一个标记，叙事文本仍然正常展示
3. **人可读**：在纯文本环境中查看对话记录时，标记的语义仍然清晰

### 标记类型与解析

```ts
// promptBuilder.ts 中的解析器
const checkRegex   = /【检定：(\w+)\s+DC(\d+)】/g
const implantRegex = /【获得义体：(.+?)】/g
const humanityRegex = /【人性变动：([+-]?\d+)】/g
const itemRegex    = /【获得物品：(.+?)】/g
```

每种标记被解析为 `DMAnnotation` 联合类型的一个变体：

```ts
type DMAnnotation =
  | { type: 'check'; attribute: AttributeKey; dc: number }
  | { type: 'implant'; implant: Omit<Implant, 'id' | 'createdAt' | 'acquiredAt'> }
  | { type: 'humanity_change'; amount: number }
  | { type: 'item'; item: GameItem }
```

**discriminated union（可辨识联合）** 的好处：TypeScript 在 `switch(annotation.type)` 的每个分支中可以精确推断 `annotation` 的类型，做到完全的编译时安全。

---

## 四、组件层级与通信

### 布局策略

```css
/* GameBoard.vue — CSS Grid 三栏固定布局 */
.game-board {
  display: grid;
  grid-template-columns: 260px 1fr 280px;
  height: 100%;
}
```

- **260px 左栏**：角色面板，固定宽度。属性面板需要稳定的阅读宽度。
- **1fr 中间**：对话区，弹性伸缩。这是用户注意力最集中的区域。
- **280px 右栏**：义体仓，固定宽度。8 格列表不需要随窗口变化。

采用 Grid 而非 Flexbox 的原因是：三栏的比例关系是固定的（不像 Flexbox 会因为内容撑开而比例失调）。

### 组件数据流

```
GameBoard（布局容器，自身无状态）
  ├── CharacterSheet    ← characterStore
  │     ├── HumanityBar ← characterStore（直接读，不通过 props）
  │     └── StatRow ×4  ← props: label, value, icon（展示组件，纯 props）
  ├── ChatPanel         ← chatStore.messages, chatStore.isLoading
  ├── InputPanel        → chatStore.sendMessage()
  ├── ImplantSlot       ← implantStore.implants
  └── DiceRoller        ← chatStore（watch 最新 DM 消息的 annotations）
        └── Modal       ← props: visible / emit: close（通用壳组件）
```

**数据获取策略：直接读 Store vs Props 传递**

| 获取方式 | 适用场景 | 例子 |
|----------|----------|------|
| 直接 import Store | 组件是某个 Store 的"天然消费者" | ChatPanel 直接读 chatStore |
| Props 传递 | 可复用的展示型组件 | StatRow 不关心数据从哪来，只负责渲染传入的 label/value |
| Watch Store | 需要响应特定状态变化的组件 | DiceRoller watch chatStore 的最新检定标记 |

**StatRow 和 HumanityBar 的区别是有意为之：**
- StatRow 是**纯展示组件**，无 Store 依赖，可复用。未来如果要在 NPC 面板显示属性，同一个组件直接复用。
- HumanityBar 是**业务组件**，感知 characterStore 的人性计算逻辑，不可复用，也没必要抽象。

### DiceRoller 的弹窗机制

DiceRoller 不是 GameBoard 的子节点——它使用 `<Teleport to="body">`（通过 Modal 组件）渲染到 `<body>` 下。原因：

1. **z-index 隔离**：避免被 Grid 容器的层叠上下文限制
2. **DOM 洁癖**：弹窗不属于三栏布局的一部分，不破坏 Grid 结构
3. **可移植**：未来 SetupWizard 或其他页面也可能需要弹窗能力

```ts
// DiceRoller 监听逻辑
watch(
  () => chatStore.messages.length,  // 消息数量变化时触发
  () => {
    const lastDM = [...chatStore.messages].reverse().find(m => m.role === 'dm')
    const checkAnno = lastDM?.annotations.find(a => a.type === 'check')
    if (checkAnno) triggerCheck(checkAnno)
  }
)
```

这个 watch 选择了 `messages.length` 作为触发器，而非 `messages` 本身。因为数组引用不变时 Vue 不会触发 watch——而 Pinia 的 persistent 插件在恢复状态时也使用相同的引用。

---

## 五、服务层设计

三个 Service 模块的共同特征：

1. **纯函数**：不依赖 Vue 响应式系统，不 import Store
2. **可测试**：输入 → 输出，无副作用（aiService 除外，它是 I/O 边界）
3. **可替换**：aiService 的 mock/real 切换不影响其他模块

### diceService：策略模式预留

```ts
interface CheckResult { rolled: number; total: number; success: boolean }

function check(attrValue: number, dc: number, diceType: 'd20' | 'd100'): CheckResult
```

`diceType` 参数预留了切换骰子系统的入口。如果后续决定从 d20 切换到 d100，只需修改调用处的参数，核心算法不变。

### promptBuilder：解析器 + 构建器

`parseDMAnnotations` 和 `buildSystemPrompt` 是一对互补函数：
- `parse` 负责**从 AI 输出中提取结构化数据**（入站）
- `build` 负责**将结构化状态编码为 AI 可理解的文本**（出站）

两者共享相同的标记格式约定，形成闭合的通信协议。

### aiService：I/O 边界

```ts
async function sendToDM(messages: ChatMessage[], config?: AIConfig): Promise<string>
```

设计为**异步函数 + 配置注入**，而非单例对象。原因：
- 未来支持多 AI 后端切换（Claude / Ollama / OpenAI）
- `config` 参数允许运行时切换模型，无需部署改动
- Phase 1 的 mock 实现和 Phase 2 的真实调用共享相同的函数签名

Mock 策略：
```ts
const MOCK_REPLIES = [
  '包含【检定：反射 DC14】的文本...',
  '包含【获得义体：...】的文本...',
]
```
Mock 回复必须包含实际标记格式，确保 `parseDMAnnotations` 的测试覆盖是真实的。

---

## 六、持久化策略

### 为什么选 localStorage 而非 IndexedDB / 后端存储？

1. **零延迟恢复**：localStorage 是同步读取，页面刷新时数据即时可用
2. **离线运行**：这是一个纯前端应用（AI 调用是唯一的网络请求），不需要后端
3. **数据量可控**：对话历史 + 角色状态的数据量在 localStorage 5MB 限制内完全够用
4. **简化运维**：不依赖数据库、不依赖服务端

### pinia-plugin-persistedstate 的工作方式

```ts
// main.ts
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)
```

在每个 Store 中声明 `persist: true`，插件自动：
1. Store 初始化时从 `localStorage[key]` 恢复状态
2. 每次 state 变更时自动序列化到 `localStorage[key]`
3. 序列化使用 `JSON.stringify`，所以 Store 中不能存储函数、Map、Set（本项目的 Store 只存纯数据，没有问题）

**不持久化什么？**
- `chatStore.isLoading`：加载状态不应该跨刷新保持
- `gameStore` 中的瞬态标记：后续如果加入临时 UI 状态，需要从 persist 中排除

可以通过 `persist: { paths: ['messages'] }` 精确控制持久化的字段，但目前全量持久化够用。

---

## 七、路由设计

```ts
routes: [
  { path: '/',       redirect: () => gameStore.phase === 'setup' ? '/setup' : '/game' },
  { path: '/setup',  component: () => import('@/components/setup/SetupWizard.vue') },
  { path: '/game',   component: () => import('@/components/game/GameBoard.vue') },
]
```

- **redirect 使用函数而非静态路径**：启动时根据存档状态决定去向，避免先渲染 `/` 再跳转的闪烁
- **懒加载** (`() => import(...)`)：setup 和 game 页面各自独立打包，首屏只加载需要的那个
- **无路由守卫**：不需要 `beforeEach` 鉴权，只有两个页面，redirect 逻辑已经覆盖

---

## 八、TypeScript 类型层级

```typescript
// ----- 基础类型 -----
Attributes          // { reflex, body, tech, street }
AttributeKey = keyof Attributes  // 'reflex' | 'body' | 'tech' | 'street'

// ----- 实体类型 -----
Implant             // 义体的完整描述
Character           // 角色完整状态（包含 Attributes + Implant[]）
ChatMessage         // 单条消息（包含 DMAnnotation[]）
WorldSetting        // 世界设定（开局后不变）
GameItem            // 背包物品

// ----- 协议类型 -----
DMAnnotation        // Discriminated Union，AI 到前端的结构化指令
AIConfig            // AI 后端的配置描述

// ----- 状态类型 -----
GamePhase           // 'setup' | 'playing' | 'paused' | 'ended'
HumanityLevel       // 'normal' | 'detached' | 'unstable' | 'psycho'
```

**类型 vs 接口的选择：**
- `interface` 用于实体（可以被扩展）
- `type` 用于联合类型和工具类型（`AttributeKey = keyof Attributes`）
- 实际使用中两者差别不大，保持一致性即可

---

## 九、关键设计决策总结

| 决策 | 选择 | 原因 |
|------|------|------|
| 状态管理 | Pinia Composition API | 类型推断优于 Options API，与 `<script setup>` 风格统一 |
| Store 拆分 | 5 个独立 Store | 按职责边界拆分，避免循环依赖 |
| AI 通信协议 | 文本标记 `【...】` | AI 友好、容错、人可读、易解析 |
| 组件数据获取 | 直读 Store > Props | 减少 prop drilling，Store 是事实来源 |
| 弹窗渲染 | Teleport to body | z-index 隔离，不污染布局 DOM |
| 持久化 | localStorage + persist 插件 | 零延迟、离线、无需后端 |
| 路由 | 函数式 redirect + 懒加载 | 根据存档状态智能跳转，按需加载 |
| 骰子系统 | 参数化 `diceType` | 预留 d20/d100 切换入口 |
| AI 调用 | 基于配置的异步函数 | 支持多后端切换，mock 和真实调用同签名 |
| 样式方案 | SCSS + CSS Variables | 变量复用 + 嵌套，无运行时开销 |
