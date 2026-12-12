# Vue 3 项目骨架方案

## 一、初始化

```bash
npm create vite@latest cyberpunk-rpg -- --template vue-ts
cd cyberpunk-rpg
npm install
npm install pinia pinia-plugin-persistedstate vue-router@4
npm install -D sass @types/node
```

## 二、目录结构

```
src/
├── main.ts                       # 入口
├── App.vue                       # 根组件
├── router/
│   └── index.ts                  # 路由：/setup → /game
├── stores/
│   ├── index.ts                  # Pinia 注册
│   ├── characterStore.ts         # 属性 + 人性
│   ├── implantStore.ts           # 义体列表
│   ├── chatStore.ts              # 对话历史
│   └── worldStore.ts             # 世界设定
├── types/
│   └── game.ts                   # 所有类型定义
├── services/
│   ├── aiService.ts              # AI API 调用（预留接口）
│   ├── diceService.ts            # 骰子逻辑
│   └── promptBuilder.ts          # System Prompt 构建
├── components/
│   ├── game/
│   │   ├── GameBoard.vue         # 主游戏面板（布局容器）
│   │   ├── ChatPanel.vue         # 对话滚动区
│   │   ├── InputPanel.vue        # 底部输入
│   │   ├── ImplantSlot.vue       # 义体仓
│   │   ├── CharacterSheet.vue    # 属性面板 + 人性条
│   │   └── DiceRoller.vue        # 骰子弹窗
│   ├── setup/
│   │   └── SetupWizard.vue       # 开局配置
│   └── ui/
│       ├── HumanityBar.vue       # 人性进度条
│       ├── StatRow.vue           # 属性行
│       └── Modal.vue             # 通用弹窗
├── styles/
│   ├── variables.scss            # 赛博朋克色板、字体
│   └── global.scss               # 全局样式
└── assets/
    └── dice/                     # 骰面素材（可选）
```

## 三、核心类型 `types/game.ts`

```typescript
// ========== 属性 ==========
export interface Attributes {
  reflex: number   // 反射
  body: number     // 肉体
  tech: number     // 技术
  street: number   // 街头
}

// ========== 义体 ==========
export type ImplantType = 'neural' | 'ocular' | 'skeletal' | 'muscular'
  | 'dermal' | 'arm' | 'leg' | 'internal' | 'experimental'

export interface Implant {
  id: string
  name: string
  type: ImplantType
  slots: number               // 占用槽位
  humanityCost: number        // 人性消耗
  effects: string             // AI 生成的效果描述
  origin: string              // 来源故事
  flaw: string                // 隐患（可选）
  upgradeHint: string         // 升级线索（可选）
  acquiredAt: number          // 获得轮次
  createdAt: number           // 时间戳
}

// ========== 角色 ==========
export interface Character {
  name: string
  background: string          // 出身
  attributes: Attributes
  humanity: number            // 当前人性
  maxHumanity: number         // 最大人性（义体会扣上限）
  implants: Implant[]
  maxImplants: number         // 8
  credits: number             // 钱
  streetCred: number          // 街头声望
}

// ========== 对话 ==========
export type MessageRole = 'player' | 'dm' | 'system'

export type DMAnnotation =
  | { type: 'check'; attribute: keyof Attributes; dc: number }
  | { type: 'implant'; implant: Omit<Implant, 'id' | 'createdAt' | 'acquiredAt'> }
  | { type: 'humanity_change'; amount: number }
  | { type: 'item'; item: GameItem }

export interface ChatMessage {
  id: string
  role: MessageRole
  content: string              // 纯文本展示
  rawContent: string           // 原始 AI 输出（含标记，用于解析）
  annotations: DMAnnotation[]  // 解析出的结构化标记
  timestamp: number
}

// ========== 世界 ==========
export interface WorldSetting {
  cityName: string
  district: string
  background: string           // 出身
  debt: string                 // 负债
  era: string                  // 年代
  extraNotes: string           // AI 共创的补充设定
}

// ========== 物品 ==========
export interface GameItem {
  id: string
  name: string
  type: 'consumable' | 'weapon' | 'tool' | 'misc' | 'key'
  description: string
  quantity: number
  origin: string               // 来源故事
}

// ========== 游戏状态 ==========
export type GamePhase = 'setup' | 'playing' | 'paused' | 'ended'

export interface GameState {
  phase: GamePhase
  turn: number                 // 当前轮次
  currentCheck: DMAnnotation & { type: 'check' } | null  // 待判定的检定
}
```

## 四、Store 设计

### `characterStore.ts`

```typescript
// 状态
character: Character  (见类型)
// getters
humanityLevel: 'normal' | 'detached' | 'unstable' | 'psycho'
checkableAttribute: (attr) => number  // 属性 + 义体加成 的和
// actions
initCharacter(name, background)
updateAttribute(attr, delta)
applyImplant(implant)      // 扣人性、加义体、超上限时触发卸载
removeImplant(implantId)   // 恢复一半人性
changeHumanity(delta)
```

### `implantStore.ts`

```typescript
// 状态
implants: Implant[]
maxSlots: 8
// getters
usedSlots: number
freeSlots: number
isFull: boolean
// actions
addImplant(implant)
upgradeImplant(id, updates)
removeImplant(id)
```

### `chatStore.ts`

```typescript
// 状态
messages: ChatMessage[]
isLoading: boolean         // AI 思考中
// getters
recentContext(n)           // 截取最近 N 条给 AI
// actions
sendMessage(text)          // 添加玩家消息 → 调 AI → 加 DM 消息
addMessage(msg)
parseAnnotations(raw)      // 从 AI 输出中提取【标记】
clearHistory()
```

### `worldStore.ts`

```typescript
// 状态
setting: WorldSetting | null
logEntries: { term, description, discoveredAt }[]
// actions
setWorld(setting)
addLogEntry(term, desc)
```

## 五、路由

```
/       → Redirect to /setup
/setup  → SetupWizard（无存档时）/ Redirect to /game
/game   → GameBoard（无存档时 Redirect to /setup）
```

## 六、AI 服务层 `services/aiService.ts`

```typescript
// 预留接口，先 mock

interface AIConfig {
  provider: 'claude' | 'ollama' | 'openai' | 'mock'
  apiKey?: string
  model?: string
  endpoint?: string
}

async function sendToDM(
  messages: ChatMessage[],
  systemPrompt: string,
  config: AIConfig
): Promise<string>

// Phase 1 用 mock：
// - 返回模板化的回复
// - 手动触发标记方便测试 UI 解析
```

Mock 策略：在 Phase 1 直接写死几条带回不同标记的示例回复，确保 ChatPanel 能正确解析 `【检定：...】` `【获得义体：...】` 并触发对应的 UI（骰子弹窗 / 义体动画）。

## 七、骰子逻辑 `services/diceService.ts`

```typescript
export function roll(dice: string): { result: number; details: number[] }
// roll('d20')     → 随机 1-20
// roll('2d6')     → 2 个 d6 的和
// roll('d100')     → 1-100

export function check(
  attributeValue: number,
  dc: number,
  diceType: 'd20' | 'd100'
): { rolled: number; total: number; success: boolean }
// 先实现 d20：d20 + 属性 vs DC
```

## 八、赛博朋克色板 `styles/variables.scss`

```scss
// 主题色
$neon-cyan:    #00f0ff;
$neon-magenta: #ff00ff;
$neon-yellow:  #ffe600;
$neon-red:     #ff3333;
$neon-green:   #00ff66;

// UI 底色
$bg-dark:      #0a0a0f;
$bg-panel:     #12121a;
$bg-card:      #1a1a24;
$bg-input:     #0d0d14;

// 文字
$text-primary:   #e0e0e0;
$text-secondary: #8888aa;
$text-dim:       #555577;

// 义体 UI
$slot-empty:   #1a1a28;
$slot-border:  #2a2a3a;
$slot-filled:  #1a2a22;

// 人性条
$humanity-high:    $neon-green;
$humanity-medium:  $neon-yellow;
$humanity-low:     $neon-red;

// 字体
$font-mono: 'JetBrains Mono', 'Fira Code', monospace;
$font-body: 'Inter', 'Noto Sans SC', sans-serif;
```

## 九、构建顺序建议

```
Step 1  项目初始化 + 色板/全局样式
Step 2  types/game.ts（类型先走通）
Step 3  stores（四个 store + Pinia 持久化）
Step 4  router + 两个路由占位页面
Step 5  GameBoard 布局骨架（三栏：属性左 / 对话中 / 义体右）
Step 6  ChatPanel + InputPanel（打字 + 回显）
Step 7  CharacterSheet + HumanityBar
Step 8  ImplantSlot（8格网格）
Step 9  aiService mock → 标记解析 → DiceRoller 弹窗触发
Step 10 SetupWizard（世界共创）
```

---

## 关键约定

- AI 标记用 `【标记名：参数...】` 格式，前端正则解析
- Pinia 全部挂 `pinia-plugin-persistedstate`，存 localStorage
- AI 调用先 mock，接口预留好，随时切真后端
- 骰子先做 d20，d100 后续加
- 人性变动要带动画（transition），视觉反馈 > 静默更新
