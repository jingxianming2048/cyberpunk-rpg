// ============================================================
// game.ts — 赛博朋克文字跑团 · 全部类型定义
// ============================================================

// ─── 属性系统 ──────────────────────────────────────────────

/** 角色四项核心属性 */
export interface Attributes {
  reflex: number   // 反射 — 射击、潜行、驾驶、反应速度
  body: number     // 肉体 — 力量、耐力、近战、承伤
  tech: number     // 技术 — 黑客、工程、义体维修
  street: number   // 街头 — 话术、交易、威吓、街头情报
}

/** 属性名的联合类型，用于检定函数参数 */
export type AttributeKey = keyof Attributes
// 等价于 'reflex' | 'body' | 'tech' | 'street'


// ─── 义体系统 ──────────────────────────────────────────────

/** 义体的身体类型分类 */
export type ImplantType =
  | 'neural'       // 神经类（脊柱加速器、反射增强）
  | 'ocular'       // 眼部（义眼、热成像）
  | 'skeletal'     // 骨骼（合金骨架、关节强化）
  | 'muscular'     // 肌肉（合成肌肉纤维）
  | 'dermal'       // 皮下（皮肤护甲、迷彩涂层）
  | 'arm'          // 手臂（全臂替换、内置武器）
  | 'leg'          // 腿部（义腿、弹跳增强）
  | 'internal'     // 内脏（肝脏过滤器、副心脏）
  | 'experimental' // 实验级（无法归类的高风险义体）

/** 义体实体 */
export interface Implant {
  id: string               // 唯一标识（生成用 Date.now().toString(36)）
  name: string             // 名称，如"合成义眼 v1"
  type: ImplantType        // 身体分类
  slots: number            // 占用槽位数（1~3）
  humanityCost: number     // 人性消耗值
  effects: string          // 被动效果描述文本
  origin: string           // 来源故事（"老陈诊所三折卖你的"）
  flaw: string             // 隐患/副作用（可为空字符串）
  upgradeHint: string      // 升级线索（可为空字符串）
  acquiredAt: number       // 获得时的游戏轮次
  createdAt: number        // 获得的时间戳
  // ─ 主动使用（斯安威斯坦类） ─
  usable: boolean          // 是否可主动激活
  useEffect: string        // 激活效果描述
  useCharges: number       // 剩余可用次数（-1 = 无限）
  useHumanityCost: number  // 每次激活消耗的人性
  bonuses: {                // 结构化属性加值
    reflex?: number
    body?: number
    tech?: number
    street?: number
  }
}


// ─── 角色 ──────────────────────────────────────────────────

/** 人性状态的四个等级 */
export type HumanityLevel =
  | 'normal'    // ≥80 — 感知和行为正常
  | 'detached'  // 50~79 — 情感疏离
  | 'unstable'  // 1~49 — 不稳定，偶发暴力/偏执冲动
  | 'psycho'    // ≤0 — 赛博精神病，游戏结束

/** 角色完整状态 */
export interface Character {
  name: string              // 角色名
  background: string        // 出身（"街头小子"/"公司狗"/"流浪者"/"拾荒黑客"）
  attributes: Attributes    // 四项属性
  humanity: number          // 当前人性值
  maxHumanity: number       // 最大人性值（初始 100，某些义体可能扣上限）
  implants: Implant[]       // 已装义体列表
  maxImplants: number       // 义体槽位上限（固定 8）
  credits: number           // 余额
  streetCred: number        // 街头声望
  hp: number                // 当前生命值
  maxHp: number             // 最大生命值
  armor: number             // 护甲（减伤）
}


// ─── 世界设定 ──────────────────────────────────────────────

/** 开局时确定、之后不变的世界设定 */
export interface WorldSetting {
  cityName: string      // 城市名（如"夜之城"）
  district: string      // 所在区域（如"下城区"）
  background: string    // 角色出身
  debt: string          // 负债描述
  era: string           // 年代（如"2077"）
  extraNotes: string    // 补充设定（AI 共创时追加）
}


// ─── 对话系统 ──────────────────────────────────────────────

/** 消息来源 */
export type MessageRole = 'player' | 'dm' | 'system'

// ─ 标记类型（Discriminated Union） ─

export interface CheckAnnotation {
  type: 'check'
  attribute: AttributeKey   // 检定属性
  dc: number                // 难度等级
}

export interface ImplantAnnotation {
  type: 'implant'
  /** 此处 Omit 掉 id/createdAt/acquiredAt，因为这三点由前端生成 */
  implant: Omit<Implant, 'id' | 'createdAt' | 'acquiredAt'>
}

export interface HumanityAnnotation {
  type: 'humanity_change'
  amount: number   // 正=恢复，负=消耗
}

export interface ItemAnnotation {
  type: 'item'
  item: GameItem
}

export interface EnemyAnnotation {
  type: 'enemy'
  enemy: Enemy
}

export interface LocationAnnotation {
  type: 'location'
  name: string
  description: string
  status: 'available' | 'locked' | 'completed'
}

export interface ChapterGoalAnnotation {
  type: 'chapter_goal'
  goal: string
}

export interface CreditAnnotation {
  type: 'credit_change'
  amount: number   // 正=获得，负=花费
}

export interface StreetCredAnnotation {
  type: 'street_cred_change'
  amount: number
}

export interface WorldEntryAnnotation {
  type: 'world_entry'
  term: string
  description: string
}

export interface OptionAnnotation {
  type: 'option'
  choices: string[]
}

export interface SceneAnnotation {
  type: 'scene'
  name: string
  description: string
}

/** DM 消息中解析出的结构化指令（Discriminated Union） */
export type DMAnnotation =
  | CheckAnnotation
  | ImplantAnnotation
  | HumanityAnnotation
  | ItemAnnotation
  | EnemyAnnotation
  | LocationAnnotation
  | ChapterGoalAnnotation
  | CreditAnnotation
  | StreetCredAnnotation
  | WorldEntryAnnotation
  | OptionAnnotation
  | SceneAnnotation

/** 单条对话消息 */
export interface ChatMessage {
  id: string                // 唯一标识
  role: MessageRole         // 谁说的
  content: string           // 展示用纯文本（已去除标记）
  rawContent: string        // 原始文本（含标记，用于调试）
  annotations: DMAnnotation[]  // 从本条消息中解析出的结构化指令
  timestamp: number         // 发送时间戳
}


// ─── 物品 ──────────────────────────────────────────────────

export interface GameItem {
  id: string
  name: string
  type: 'consumable' | 'weapon' | 'tool' | 'misc' | 'key'
  description: string
  quantity: number
  origin: string   // 来源故事
  damage: string    // 武器伤害表达式（如 "2d6"），非武器为空
}


// ─── 游戏全局状态 ──────────────────────────────────────────

export type GamePhase = 'setup' | 'playing' | 'paused' | 'ended'

export interface GameState {
  phase: GamePhase     // 当前游戏阶段
  turn: number         // 当前轮次
}


// ─── AI 配置 ───────────────────────────────────────────────

export interface AIConfig {
  provider: 'claude' | 'ollama' | 'openai' | 'mock'
  apiKey?: string
  model?: string
  endpoint?: string
}

// ─── 战斗 ──────────────────────────────────────────────────

export interface Enemy {
  name: string
  hp: number
  maxHp: number
  ac: number           // 护甲等级（命中 DC）
  damage: string       // 伤害表达式（如 "1d8"）
}

export interface CombatState {
  active: boolean
  enemy: Enemy | null
}
