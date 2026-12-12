# 版本记录 v0.2.0 — ADV 重构

> 日期：2026-06-10 09:26 GMT+8 | 构建：✅ 76 modules, 0 errors

---

## 概述

**核心变更：三栏聊天式 RPG → 单栏 ADV 视觉小说式交互。**

交互范式从「自由打字 → AI 回复」转向「AI 叙事 + typewriter → 可点击选项」，类似 Fate/stay night 的文字冒险体验。自由输入保留为辅助模式。

触发来源：`problem.md` 中 9 条浅玩体验反馈。

---

## ✅ 本版已完成 — 详细方案

---

### 一、交互范式重构

#### 1.1 GameBoard 布局重写

**文件：** `src/components/game/GameBoard.vue`

**旧布局（三栏 Grid）：**
```
┌── 260px ──┬────── 1fr ──────┬── 280px ──┐
│ Character  │ ChatPanel       │ Implant    │
│ Sheet      │ MapPanel        │ Slot       │
│ NPC Panel  │ CombatPanel     │ Inventory  │
│ WorldLog   │ NetrunPanel     │            │
│            │ InputPanel      │            │
└───────────┴─────────────────┴───────────┘
```

**新布局（单栏 flex 列）：**
```scss
.adv-board {
  height: 100%;
  display: flex;
  flex-direction: column;
  max-width: 800px;
  margin: 0 auto;          // 居中
  border-left: 1px solid $slot-border;
  border-right: 1px solid $slot-border;
}

.adv-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
```

**组件树：**
```
GameBoard
├── SceneView          ← 🆕 顶部 140px 场景展示
├── .adv-main          ← flex-1 核心区
│   ├── MessageBox     ← 🆕 typewriter 叙事
│   ├── CombatPanel    ← ♻️ 战斗 HP 条 + 按钮
│   ├── NetrunPanel    ← 保留
│   ├── ChoicePanel    ← 🆕 可点击选项
│   └── InputPanel     ← 保留（自由输入）
├── .adv-footer        ← 底部状态栏
│   ├── 章节目标
│   ├── €$ 余额 / 声望 / 轮次
│   └── [存档] [≡ 菜单]
├── DiceRoller
├── MenuOverlay        ← 🆕 菜单弹窗
├── SaveManager
└── ImplantReplaceModal
```

**模板结构：**
```vue
<template>
  <div class="adv-board">
    <SceneView />
    <div class="adv-main">
      <MessageBox />
      <CombatPanel />
      <NetrunPanel />
      <ChoicePanel />
      <InputPanel />
    </div>
    <footer class="adv-footer">
      <div class="footer-left">
        <span class="footer-goal">⚡ {{ world.chapterGoal }}</span>
      </div>
      <div class="footer-right">
        <span>€${{ credits }}</span>
        <span>声望 {{ streetCred }}</span>
        <span>轮 {{ turn }}</span>
        <button @click="showSaveManager = true">💾</button>
        <button @click="showMenu = true">≡ 菜单</button>
      </div>
    </footer>
    <!-- 覆盖层组件 -->
    <DiceRoller />
    <MenuOverlay v-if="showMenu" @close="showMenu = false" />
    <SaveManager :visible="showSaveManager" @close="showSaveManager = false" />
    <ImplantReplaceModal ... />
  </div>
</template>
```

**设计决策：**
- 最大宽度 800px — 类似 Kindle 的阅读宽度，文字行不会太长
- 左右 border 作为视觉边界 — 暗示这是一个"游戏窗口"
- 所有旧侧边栏内容（角色/义体/物品/NPC/词条）移入 MenuOverlay，按需弹出


#### 1.2 SceneView — 场景展示区

**文件：** `src/components/game/SceneView.vue` 🆕

**数据来源：**
```js
const scene = computed(() => world.currentScene)
const sceneName = computed(() => scene.value?.name || world.world?.district || '夜之城')
const sceneDesc = computed(() => scene.value?.description || '')
```

**视觉层次：**
```
┌────────────────────────────────────────┐
│  radial-gradient 径向辉光（霓虹青+洋红）  │  ← .scene-bg
│  repeating-linear-gradient 扫描线       │  ← .scanlines
│  linear-gradient 底部霓虹线             │  ← .neon-glow
│                                        │
│          「 下城区 · 雨巷 」              │  ← .scene-name (20px mono)
│          霓虹招牌的雨滴顺着锈迹流下        │  ← .scene-desc (11px italic)
│                                        │
│                         ⚔ 战斗中        │  ← .badge (条件渲染)
└────────────────────────────────────────┘
```

**人性 glitch 特效：**
```scss
.scene-view.glitch {
  animation: sceneGlitch 0.3s infinite;
  animation-play-state: paused;   // 默认不播放，避免持续闪烁
  &:hover { animation-play-state: running; }
}

@keyframes sceneGlitch {
  0%, 100% { transform: translate(0); }
  20% { transform: translate(-2px, 1px); }
  40% { transform: translate(2px, -1px); }
  60% { transform: translate(-1px, 0); }
  80% { transform: translate(1px, 0); }
}
```
- 只有 `humanityLevel === 'unstable'` 时添加 `.glitch` class
- `paused` 默认 + `:hover` 触发 — 防止持续动画干扰阅读


#### 1.3 MessageBox — Typewriter 叙事框

**文件：** `src/components/game/MessageBox.vue` 🆕

**核心逻辑：**

```js
// 最后一条 DM 消息
const lastDmMessage = computed(() => {
  const reversed = [...chat.messages].reverse()
  return reversed.find(m => m.role === 'dm') || null
})

// typewriter 核心
const revealedLength = ref(0)
const isTyping = ref(false)
let typeTimer = null

const displayText = computed(() => {
  if (!lastDmMessage.value) return ''
  const full = lastDmMessage.value.content
  if (revealedLength.value >= full.length) return full
  return full.slice(0, revealedLength.value)
})

// 新消息到达 → 开始打字
watch(() => lastDmMessage.value?.id, (newId, oldId) => {
  if (newId && newId !== oldId) {
    chat.typingComplete = false    // 锁定选项显示
    startTypewriter()
  }
})

function startTypewriter() {
  clearInterval(typeTimer)
  revealedLength.value = 0
  isTyping.value = true
  const full = lastDmMessage.value?.content || ''
  const SPEED = 30  // ms per char

  typeTimer = setInterval(() => {
    if (revealedLength.value < full.length) {
      revealedLength.value++
    } else {
      clearInterval(typeTimer)
      isTyping.value = false
      chat.typingComplete = true    // 解锁选项显示
    }
  }, SPEED)
}

// 点击跳过
function skip() {
  if (isTyping.value) {
    clearInterval(typeTimer)
    revealedLength.value = full.length
    isTyping.value = false
    chat.typingComplete = true
  }
}
```

**关键设计：typingComplete 信号链**
```
chatStore.typingComplete
  ├── false ← watch 检测到新 DM 消息 ID
  ├── true  ← typewriter setInterval 完成 / skip() 被调用
  └── ChoicePanel 的 computed visible 依赖此值
```

这样选项只在**打字完成后**才淡入显示，完全模拟 ADV 的节奏感。

**历史消息：**
```vue
<details v-if="playerMessages.length > 0 || systemMessages.length > 0">
  <summary class="toggle-summary">历史消息 ({{ chat.messages.length }}条)</summary>
  <div class="history-list">
    <div v-for="msg in chat.messages" :key="msg.id" :class="['history-msg', `msg-${msg.role}`]">
      <span class="msg-role-tag">▶ 你 / ■ DM / ◆ 系统</span>
      <span class="msg-text">{{ msg.content }}</span>
    </div>
  </div>
</details>
```
- 历史默认折叠，不干扰 ADV 沉浸感
- 展开后最多 240px 高度滚动


#### 1.4 ChoicePanel — 可点击选项区

**文件：** `src/components/game/ChoicePanel.vue` 🆕

**数据流：**
```js
// 从最后一条 DM 消息的 annotations 中提取选项
const currentOptions = computed(() => {
  const reversed = [...chat.messages].reverse()
  const lastDm = reversed.find(m => m.role === 'dm')
  if (!lastDm) return []
  const optionAnno = lastDm.annotations.find(a => a.type === 'option')
  return optionAnno?.choices || []
})

// 可见性：多重条件
const visible = computed(() => {
  if (chat.isLoading) return false          // AI 响应中
  if (consumed.value) return false           // 玩家已选
  if (game.combat.active) return false       // 战斗中（用 CombatPanel）
  if (!chat.typingComplete) return false     // 打字进行中
  return currentOptions.value.length > 0
})
```

**点击选项：**
```js
function selectOption(choice) {
  consumed.value = true    // 隐藏选项
  chat.sendMessage(choice) // 作为玩家消息发送
}
```

**过渡动画：**
```scss
.options-fade-enter-active { transition: all 0.4s ease; }
.options-fade-leave-active { transition: all 0.2s ease; }
.options-fade-enter-from { opacity: 0; transform: translateY(10px); }
.options-fade-leave-to   { opacity: 0; transform: translateY(-5px); }
```

**按钮交互：**
```scss
.choice-btn {
  padding: 10px 14px;
  background: rgba($bg-input, 0.6);
  border: 1px solid rgba($slot-border, 0.6);
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    background: rgba($neon-cyan, 0.08);
    border-color: rgba($neon-cyan, 0.4);
    .choice-icon { color: $neon-cyan; transform: translateX(3px); }
  }

  &:active:not(:disabled) { transform: scale(0.99); }
}
```

**选项门控预留：**
```js
// 当前为 stub，后续版本实现
function isLocked(choice) { return false }
function lockReason(choice) { return '' }
```
- 按钮 `:class="{ locked: isLocked(choice) }"` 已就绪
- 只需扩展解析逻辑即可启用


#### 1.5 MenuOverlay — 菜单系统

**文件：** `src/components/game/MenuOverlay.vue` 🆕

**布局：**
```
┌─────────────────────────────────────────────┐
│ ┌ 140px ──┬── flex-1 ──────────────────────┐│
│ │ 菜单      │                               ││
│ │          │  内容面板（根据 activePanel     ││
│ │ 📋 角色  │   条件渲染 6 个面板之一）        ││
│ │ ⚙️ 义体  │                               ││
│ │ 🎒 物品  │  · 角色: 属性条 + HP + 信用点  ││
│ │ 👤 人物  │  · 义体: 卡片列表 + 激活状态   ││
│ │ 📖 词条  │  · 物品: 分类 + 使用/装备按钮  ││
│ │ 💾 存档  │  · 人物: NPC 卡 + 印象         ││
│ │          │  · 词条: 术语 + 描述           ││
│ │ ✕ 关闭   │  · 存档: 导出/导入 + 返回首页  ││
│ └─────────┴────────────────────────────────┘│
└─────────────────────────────────────────────┘
```

**6 个面板内容：**

| 面板 | 数据源 | 交互 |
|------|--------|------|
| 角色 | `characterStore.character` | 属性 (0-5 bar) + HP/护甲/信用点/声望 |
| 义体 | `implantStore.implants` | 名称/槽位/人性消耗/效果/来源/激活状态 |
| 物品 | `characterStore.character.items` | 按类型着色 + consumable 使用 + weapon 装备 |
| NPC | `worldStore.knownNpcs` | 名称/身份/位置/印象，按相遇时间排序 |
| 词条 | `worldStore.logEntries` | 词条名 + 描述 |
| 存档 | — | 返回首页按钮 + 提示文字 |

**导航交互：**
```js
const activePanel = ref(null)
// 点击导航项 → activePanel = key
// 再次点击同一项 → activePanel = null（收起）
```

---

### 二、AI 协议扩展

#### 2.1 新增标记

**文件：** `src/services/promptBuilder.js`

**选项标记解析：**
```js
// 【选项：文本1|文本2|文本3】
const optionRegex = /【选项：(.+?)】/g
while ((match = optionRegex.exec(raw)) !== null) {
  const choices = match[1].split('|').map(s => s.trim()).filter(Boolean)
  if (choices.length > 0) {
    annotations.push({ type: 'option', choices })
  }
}
```
- `|` 分隔选项文本
- 自动 trim 空白 + 过滤空字符串
- 无选项时不推入 annotations（降级处理）

**场景标记解析：**
```js
// 【场景：名称|氛围描述】
const sceneRegex = /【场景：(.+?)】/g
while ((match = sceneRegex.exec(raw)) !== null) {
  const parts = match[1].split('|')
  const [name, description] = parts
  annotations.push({
    type: 'scene',
    name: name.trim(),
    description: description?.trim() || ''
  })
}
```

#### 2.2 ADV 风格 System Prompt

**文件：** `src/services/promptBuilder.js` — `buildSystemPrompt()`

**改动对比：**

| 旧规则 | 新规则 | 原因 |
|--------|--------|------|
| 无字数限制 | 每次回复 3-6 句话 | 适合 MessageBox 阅读，不撑爆叙事区 |
| 选项可选 | **必须提供 2~4 个选项** | ChoicePanel 的核心数据来源 |
| 无场景概念 | 场景切换用 `【场景】` 标记 | SceneView 显示 |
| 无叙事约束 | 玩家试图跳关时温和拒绝 | 防止开局直奔终点 |
| 无状态注入 | Prompt 中注入当前场景信息 | AI 叙事保持场景连续性 |

**新增 Prompt 片段：**
```
重要规则：
1. 用冰冷但细腻的中文叙事。句子短，意象具体，不说教。每次回复控制在3-6句话。
2. **每次回复末尾必须提供 2~4 个可选行动**，用格式：【选项：行动1|行动2|行动3】。
   选项应基于当前场景和角色状态，给玩家明确的选择方向。选项之间用 | 分隔。
3. 场景切换时用：【场景：场景名|氛围描述】。场景是玩家当前所在位置的标签，不要频繁切换。
...
16. **叙事约束**：玩家可能尝试跳过剧情直奔终点。如果玩家的行动与当前章节目标差距过大，
    用叙事方式温和拒绝或推迟，而不是直接允许。控制叙事节奏。
17. 街头声望影响选项出现：声望0-2时NPC态度冷淡；声望3-5时帮派认识你；声望6+时黑市展示稀有货品。
```

**注入当前场景：**
```js
const sceneInfo = world.currentScene
  ? `\n当前场景：${world.currentScene.name} — ${world.currentScene.description}`
  : ''
```

#### 2.3 TypeScript 类型更新

**文件：** `src/types/game.ts`

```ts
// ─ 新增标记类型 ─

export interface OptionAnnotation {
  type: 'option'
  choices: string[]        // AI 提供的选项文本数组
}

export interface SceneAnnotation {
  type: 'scene'
  name: string             // 场景名称
  description: string      // 氛围描述
}

// DMAnnotation 联合类型追加
export type DMAnnotation =
  | CheckAnnotation
  | ImplantAnnotation
  // ... 其他已有类型 ...
  | OptionAnnotation        // ← 新增
  | SceneAnnotation         // ← 新增
```

---

### 三、游戏平衡

#### 3.1 属性上限 5 → 3

**文件：** `src/components/setup/SetupWizard.vue`

**改动：**
```js
// 旧
const ATTR_MAX = 5

// 新
const ATTR_MAX = 3
```

**设计意图：**
- 开局分配 4 点，单项上限 3
- 属性提升的唯一途径是义体（义体 bonuses 字段可突破到 4~5）
- 防止开局点满力量直接横推高难内容（problem.md #5）

**对 SetupWizard UI 的影响：**
- 5 格条形指示器仍存在（CSS 自适应 bar-seg 数量）
- + 按钮在属性达到 3 时自动 disabled

---

### 四、Bug 修复

#### 4.1 战斗 HP=0 仍可攻击

**涉及文件：** `CombatPanel.vue`、`chatStore.js`

**CombatPanel 修复：**
```js
// 攻击按钮 disabled 条件
:disabled="chat.isLoading || isDowned || (enemy && enemy.hp <= 0)"

// attack() 函数自动结束
function attack() {
  if (!enemy.value || enemy.value.hp <= 0) return
  // ...
  if (newHp <= 0) {
    chat.sendMessage(`${enemy.value.name} 被击败了！`)
    return    // sendMessage 会触发 AI 回复，AI 应输出【战斗结束】
  }
}
```

**chatStore 兜底：**
```js
async function sendMessage(text) {
  // 兜底：战斗中敌人 HP 已归零但未结束战斗
  const game = useGameStore()
  if (game.combat.active && game.combat.enemy && game.combat.enemy.hp <= 0) {
    game.endCombat()
    addMessage('system', '敌人已被击败。')
  }
  // ... 正常流程
}
```
- 两层防护：CombatPanel UI 层 + chatStore 数据层
- 即使 AI 忘记输出 `【战斗结束】`，sendMessage 兜底也会清掉战斗状态

#### 4.2 战斗中 AI 给探索选项

**文件：** `promptBuilder.js`

**System Prompt 注入战斗状态：**
```js
const combatInfo = game.combat.active && game.combat.enemy
  ? `\n当前战斗中：${game.combat.enemy.name}（HP ${game.combat.enemy.hp}/${game.combat.enemy.maxHp}）`
  : ''
```

**Prompt 规则：**
```
13. 战斗开始用：【敌人：名称|HP|AC|伤害表达式】。
    战斗中选项改为战斗行动（攻击/防御/使用义体/逃跑）。
    敌人HP归零后必须用【战斗结束】。
```

#### 4.3 option/scene annotation 未被处理

**文件：** `chatStore.js` — `applyAnnotationSideEffects()`

```js
case 'scene':
  world.setScene(anno.name, anno.description)
  break

case 'option':
  // 选项由 ChoicePanel 消费，这里不处理
  break
```

---

### 五、新增状态

#### 5.1 chatStore.typingComplete

**文件：** `src/stores/chatStore.js`

```js
const typingComplete = ref(true)  // 初始 true（无消息时）

// 在 return 中导出
return {
  // ...
  typingComplete,
  // ...
}
```

**生命周期：**
```
新 DM 消息到达 → typingComplete = false（MessageBox watch 触发）
typewriter 完成   → typingComplete = true  （MessageBox setInterval/skip）
玩家点击选项      → typingComplete = true  （sendMessage 后新的 DM 消息会重新置 false）
```

**消费者：** ChoicePanel 的 `visible` computed 依赖 `chat.typingComplete`

#### 5.2 worldStore.currentScene

**文件：** `src/stores/worldStore.js`

```js
const currentScene = ref(null)

function setScene(name, description) {
  currentScene.value = { name, description }
}

// 在 return 中导出
return {
  // ...
  currentScene,
  setScene,
  // ...
}
```

**消费者：**
- `SceneView.vue` → 显示场景名 + 描述
- `promptBuilder.js` → 注入 System Prompt

---

## 🟡 未完成 — 详细执行方案

---

### 🔴 优先级 1 — 深度系统

---

#### 方案 A：死亡机制 / Bad End 系统

**来源：** problem.md #8「赛博朋克世界，玩家怎么会一直不死」

**三层死亡模型：**

```
HP > 0  →  正常行动
HP = 0  →  倒地 (downed)
           ├── 3 轮内有救治 → 恢复 HP=1，随机永久创伤
           └── 3 轮无救治   → 濒死 (dying) → 肉体 DC15 检定
                               ├── 成功 → HP=1，随机永久创伤
                               └── 失败 → 死亡 (dead) → Bad End 画面
```

**人性 = 0 → 赛博精神病 → 直接 Bad End**

**执行步骤：**

**Step 1 — characterStore 新增字段：**
```js
// src/stores/characterStore.js

const deathCountdown = ref(0)    // 倒地后倒计时（轮次）
const traumas = ref([])          // 永久创伤 [{ name, description, penalty }]
const isDead = computed(() => character.value.status === 'dead'
  || (character.value.humanity <= 0 && character.value.status !== 'setup'))

function markDowned() {
  character.value.status = 'downed'
  deathCountdown.value = 3       // 3 轮倒计时
}

function tickDeathCountdown() {
  if (deathCountdown.value > 0) {
    deathCountdown.value--
    if (deathCountdown.value <= 0) {
      character.value.status = 'dying'
    }
  }
}

function addTrauma() {
  const pool = [
    { name: '神经损伤', description: '右臂间歇性震颤', penalty: { reflex: -1 } },
    { name: '内脏破裂', description: '未经修复的肝脏损伤', penalty: { body: -1 } },
    { name: '记忆损伤', description: '部分记忆丢失', penalty: { tech: -1 } },
    { name: '面部疤痕', description: '让人不安的外貌', penalty: { street: -1 } },
  ]
  const trauma = pool[Math.floor(Math.random() * pool.length)]
  traumas.value.push(trauma)
  return trauma
}

// 在 return 中导出：
deathCountdown, traumas, isDead, markDowned, tickDeathCountdown, addTrauma
```

**Step 2 — 新建 BadEndScreen.vue：**
```vue
<!-- src/components/game/BadEndScreen.vue -->
<script setup>
import { useCharacterStore } from '@/stores/characterStore.js'
import { useChatStore } from '@/stores/chatStore.js'
import { computed } from 'vue'

const emit = defineEmits(['checkpoint', 'loadSave', 'title'])

const character = useCharacterStore()
const chat = useChatStore()

const deathNarrative = computed(() => {
  if (character.character.humanity <= 0) {
    return `霓虹灯最后一次闪烁。你不再是人了。
那些金属和电路完成了接管。
街头会流传一个新的名字——但不是你的。`
  }
  return `雨水冲刷着你的身体，霓虹灯在越来越模糊的视线中变成一片光晕。
最后一个念头：${character.character.debt || '欠的债还没还'}。`
})
</script>

<template>
  <Teleport to="body">
    <div class="badend-overlay">
      <div class="badend-box">
        <div class="badend-title">▓▓ BAD END ▓▓</div>
        <p class="badend-text">{{ deathNarrative }}</p>
        <div class="badend-stats">
          <span>存活 {{ game.turn }} 轮</span>
          <span>声望 {{ character.character.streetCred }}</span>
        </div>
        <div class="badend-actions">
          <button @click="emit('checkpoint')">↩ 回到上一个选择点</button>
          <button @click="emit('loadSave')">📂 加载存档</button>
          <button @click="emit('title')">🏠 返回标题</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.badend-overlay {
  position: fixed; inset: 0;
  background: rgba(0, 0, 0, 0.9);
  z-index: 300;
  display: flex; align-items: center; justify-content: center;
  animation: badendFadeIn 1.5s ease;
}

.badend-box {
  text-align: center; max-width: 500px; padding: 40px;
}

.badend-title {
  font-family: $font-mono; font-size: 28px; color: $neon-red;
  letter-spacing: 6px; margin-bottom: 24px;
  text-shadow: 0 0 20px rgba($neon-red, 0.5);
}

.badend-text {
  font-size: 14px; line-height: 2; color: $text-secondary;
  margin-bottom: 24px; white-space: pre-wrap;
}

.badend-stats {
  display: flex; justify-content: center; gap: 24px;
  font-family: $font-mono; font-size: 12px; color: $text-dim;
  margin-bottom: 32px;
}

.badend-actions {
  display: flex; flex-direction: column; gap: 8px; align-items: center;

  button {
    background: transparent; border: 1px solid $slot-border;
    color: $text-dim; font-family: $font-mono; font-size: 13px;
    padding: 10px 24px; cursor: pointer; letter-spacing: 1px;
    transition: all 0.2s;
    &:hover { border-color: $neon-cyan; color: $neon-cyan; }
  }
}

@keyframes badendFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>
```

**Step 3 — GameBoard 集成 Bad End：**
```js
// GameBoard.vue 新增
const showBadEnd = ref(false)
const checkpointStack = ref([])  // 选择前快照栈

// 每次 sendMessage 前（chat store 中或 watch）：
// 推入当前状态快照到 checkpointStack（最多保留 10 个）

function restoreCheckpoint() {
  const cp = checkpointStack.value.pop()
  if (cp) {
    gameStore.$patch(cp.game)
    characterStore.$patch(cp.character)
    // ...
    showBadEnd.value = false
  }
}

// watch character.isDead
watch(() => character.isDead, (dead) => {
  if (dead) showBadEnd.value = true
})

// 人性=0 直接死
watch(() => character.character.humanity, (h) => {
  if (h <= 0 && character.character.status === 'alive') {
    character.character.status = 'dead'
    showBadEnd.value = true
  }
})
```

**Step 4 — chatStore 检查点快照：**
```js
// src/stores/chatStore.js — sendMessage 开头
const checkpoint = {
  game: JSON.parse(JSON.stringify(game.$state)),
  character: JSON.parse(JSON.stringify(character.$state)),
  implant: JSON.parse(JSON.stringify(implantStore.$state)),
  world: JSON.parse(JSON.stringify(worldStore.$state)),
}
// 存入 GameBoard 的 checkpointStack（通过 provide/inject 或 store）
```

**涉及文件：** `characterStore.js`（+40行）、`BadEndScreen.vue`（🆕 ~120行）、`GameBoard.vue`（+30行）、`chatStore.js`（+15行）

**预估工作量：** 半天

---

#### 方案 B：人性隐藏 + 赛博精神病

**来源：** problem.md #9「人性应作为隐藏数值，低人性进入赛博精神病」

**执行步骤：**

**Step 1 — HumanityBar 条件渲染：**
```vue
<!-- src/components/ui/HumanityBar.vue -->
<template>
  <div v-if="character.humanityLevel !== 'normal'" class="humanity-bar">
    <!-- 现有内容 -->
  </div>
</template>
```
- `humanityLevel === 'normal'` 时完全不可见
- 其他状态正常显示（带颜色变化）

**Step 2 — 新建 HumanGlitch.vue：**
```vue
<!-- src/components/game/HumanGlitch.vue -->
<script setup>
import { useCharacterStore } from '@/stores/characterStore.js'
import { computed } from 'vue'

const character = useCharacterStore()

const showGlitch = computed(() =>
  ['detached', 'unstable', 'psycho'].includes(character.humanityLevel)
)

const glitchIntensity = computed(() => {
  switch (character.humanityLevel) {
    case 'detached': return 'low'
    case 'unstable': return 'medium'
    case 'psycho':   return 'high'
    default:         return 'none'
  }
})
</script>

<template>
  <Teleport to="body">
    <div v-if="showGlitch" :class="['glitch-overlay', glitchIntensity]">
      <!-- 疏离: 边角微扫 -->
      <div v-if="glitchIntensity === 'low'" class="glitch-corner top-left"></div>
      <div v-if="glitchIntensity === 'low'" class="glitch-corner bottom-right"></div>

      <!-- 不稳: 全屏扫描线 -->
      <div v-if="glitchIntensity === 'medium'" class="glitch-scanlines"></div>
      <div v-if="glitchIntensity === 'medium'" class="glitch-flicker"></div>

      <!-- 精神病: 红色闪烁 -->
      <div v-if="glitchIntensity === 'high'" class="glitch-red"></div>
      <div v-if="glitchIntensity === 'high'" class="glitch-noise"></div>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
.glitch-overlay {
  position: fixed; inset: 0; pointer-events: none; z-index: 50;
}

.glitch-corner {
  position: absolute;
  width: 100px; height: 60px;
  border: 1px solid rgba(#00f0ff, 0.15);
  &.top-left { top: 10px; left: 10px; border-right: 0; border-bottom: 0; }
  &.bottom-right { bottom: 10px; right: 10px; border-left: 0; border-top: 0; }
}

.glitch-scanlines {
  position: absolute; inset: 0;
  background: repeating-linear-gradient(
    0deg, transparent, transparent 2px,
    rgba(0, 0, 0, 0.08) 2px, rgba(0, 0, 0, 0.08) 4px
  );
}

.glitch-flicker {
  position: absolute; inset: 0;
  background: rgba(0, 240, 255, 0.02);
  animation: flicker 3s infinite;
}

.glitch-red {
  position: absolute; inset: 0;
  background: rgba(255, 0, 0, 0.06);
  animation: redPulse 1s infinite;
}

.glitch-noise {
  position: absolute; inset: 0;
  opacity: 0.03;
  background-image: url("data:image/svg+xml,..."); // noise SVG
  animation: noiseShift 0.1s infinite;
}

@keyframes flicker {
  0%, 100% { opacity: 0; }
  50% { opacity: 1; }
}

@keyframes redPulse {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}
</style>
```

**Step 3 — GameBoard 集成 Glitch：**
```vue
<!-- GameBoard.vue -->
<HumanGlitch />
```
- 放在模板末尾，作为全局覆盖层

**Step 4 — System Prompt 人性隐藏规则：**
```
18. 人性是隐藏数值。正常状态下角色面板不显示人性条。
    人性 < 50 时叙事变冷，选项中出现一些偏执或暴力的选择。
    人性 < 20 时画面出现干扰（glitch），玩家偶尔需要检定抵抗冲动。
    人性 ≤ 0 时角色变成赛博精神病，游戏结束。
    不要在叙事中直接提及人性数值，只通过角色的感知和行为暗示。
```

**Step 5 — AI 选项配合：**
- 人性 50-79：选项语气变冷、无情感色彩，减少「帮助别人」类的利他选项
- 人性 20-49：出现红色标注的暴力/偏执选项（如「给他一刀」「他在跟踪你」）
- 选项门控系统可扩展支持人性条件

**涉及文件：** `HumanityBar.vue`（1行改动）、`HumanGlitch.vue`（🆕 ~100行）、`GameBoard.vue`（+1行）、`promptBuilder.js`（+4行规则）

**预估工作量：** 2-3 小时

---

### 🟡 优先级 2 — 增强体验

---

#### 方案 C：选项门控

**执行步骤：**

**Step 1 — 扩展标记格式：**
```
【选项：徒手掰开铁门{req:body:4}|绕路过去|放弃】
【选项：入侵终端{req:tech:3}|暴力破解|走开】
【选项：找黑市商人{req:rep:3}|在街上碰运气】
```

**Step 2 — ChoicePanel 解析门控：**
```js
// src/components/game/ChoicePanel.vue

function parseGate(choice) {
  const match = choice.match(/^(.*?)\{req:(\w+):(\d+)\}$/)
  if (!match) return { text: choice, locked: false }
  const text = match[1]
  const type = match[2]   // 'body' | 'tech' | 'reflex' | 'street' | 'rep'
  const required = parseInt(match[3])
  const current = type === 'rep'
    ? character.character.streetCred
    : character.character.attributes[type]
  return {
    text,
    locked: current < required,
    reason: type === 'rep'
      ? `需要声望 ${required}`
      : `需要${attrLabels[type]} ${required}`
  }
}
```

**Step 3 — 渲染门控选项：**
```vue
<button
  v-for="(choice, i) in currentOptions"
  :key="i"
  class="choice-btn"
  :class="{ locked: parseGate(choice).locked }"
  :disabled="parseGate(choice).locked"
  @click="selectOption(parseGate(choice).text)"
>
  <span class="choice-icon">▸</span>
  <span class="choice-text">{{ parseGate(choice).text }}</span>
  <span v-if="parseGate(choice).locked" class="choice-lock">
    🔒 {{ parseGate(choice).reason }}
  </span>
</button>
```

**涉及文件：** `ChoicePanel.vue`（+30行）、`promptBuilder.js`（+1行规则）

**预估工作量：** 1 小时

---

#### 方案 D：DiceRoller 结果回写对话

**执行步骤：**

**Step 1 — DiceRoller close() 加回写：**
```js
// src/components/game/DiceRoller.vue

const attrLabels = { reflex: '反射', body: '肉体', tech: '技术', street: '街头' }

function applyResult() {
  if (!rollResult.value || !currentCheck.value) return
  
  const check = currentCheck.value
  const result = rollResult.value
  const bonus = character.getCheckBonus(check.attribute)
  const label = attrLabels[check.attribute]
  const status = result.success ? '成功' : '失败'
  
  chat.addMessage('system',
    `【检定】${label}：d20=${result.rolled} + ${bonus} = ${result.total}，DC ${check.dc} → ${status}`
  )
}

// 在 close() 开头调用 applyResult()
function close() {
  applyResult()
  visible.value = false
  currentCheck.value = null
  rollResult.value = null
}
```

**涉及文件：** `DiceRoller.vue`（+10行）

**预估工作量：** 15 分钟

---

#### 方案 E：NPC 羁绊/关系系统

**执行步骤：**

**Step 1 — 新标记：**
```
【NPC关系：NPC名|关系变化|原因】
  例：【NPC关系：老陈|+10|免费帮你修了一次义体】
      【NPC关系：公司安保|-20|你杀了他三个同事】
```

**Step 2 — promptBuilder 解析：**
```js
// src/services/promptBuilder.js
const npcRelRegex = /【NPC关系：(.+?)】/g
while ((match = npcRelRegex.exec(raw)) !== null) {
  const parts = match[1].split('|')
  annotations.push({
    type: 'npc_relationship',
    name: parts[0].trim(),
    change: parseInt(parts[1]) || 0,
    reason: parts[2]?.trim() || ''
  })
}
```

**Step 3 — worldStore 扩展 NPC 模型：**
```js
// worldStore.knownNpcs 每项扩为：
{
  name: '老陈',
  role: '街头义体医生',
  location: '下城区后巷',
  impression: '欠他一条命，但他从没提过',
  relationScore: 10,     // ← 新增
  metAt: 1700000000000,
  history: []            // ← 新增 [{ change, reason, timestamp }]
}

function changeRelation(name, delta, reason) {
  const npc = knownNpcs.value.find(n => n.name === name)
  if (npc) {
    npc.relationScore = (npc.relationScore || 0) + delta
    npc.history = npc.history || []
    npc.history.push({ change: delta, reason, timestamp: Date.now() })
  }
}
```

**Step 4 — chatStore 副作用：**
```js
case 'npc_relationship':
  world.changeRelation(anno.name, anno.change, anno.reason)
  break
```

**Step 5 — MenuOverlay NPC 面板显示关系：**
```vue
<!-- 在 NPC 卡片中 -->
<div class="npc-relation" :class="{ positive: npc.relationScore > 0, negative: npc.relationScore < 0 }">
  关系：{{ npc.relationScore > 0 ? '+' : '' }}{{ npc.relationScore || 0 }}
</div>
```

**Step 6 — System Prompt 规则：**
```
18. NPC 关系变动用：【NPC关系：NPC名|关系变化±数值|原因】
    正关系NPC提供帮助、降价、情报；负关系NPC拒绝服务、告密、敌对。
    根据 relationScore 调整该 NPC 在叙事中的态度。
```

**涉及文件：** `promptBuilder.js`（+10行）、`worldStore.js`（+15行）、`chatStore.js`（+3行）、`MenuOverlay.vue`（+5行）

**预估工作量：** 1.5 小时

---

#### 方案 F：属性成长

**执行步骤：**

**Step 1 — 新标记：**
```
【属性成长：属性名|+数值|原因】
  例：【属性成长：tech|+1|连续3次成功破解系统】
```

**Step 2 — promptBuilder 解析：**
```js
const attrGrowthRegex = /【属性成长：(.+?)】/g
while ((match = attrGrowthRegex.exec(raw)) !== null) {
  const parts = match[1].split('|')
  annotations.push({
    type: 'attribute_growth',
    attribute: parts[0].trim(),
    amount: parseInt(parts[1]) || 1,
    reason: parts[2]?.trim() || ''
  })
}
```

**Step 3 — characterStore：**
```js
// 已有 updateAttribute(attr, delta)，直接复用
```

**Step 4 — chatStore 副作用：**
```js
case 'attribute_growth':
  character.updateAttribute(anno.attribute, anno.amount)
  addMessage('system', `【属性成长】${attrLabels[anno.attribute]} ${anno.amount > 0 ? '+' : ''}${anno.amount} — ${anno.reason}`)
  break
```

**Step 5 — System Prompt 规则：**
```
属性成长规则：
  · 只有在角色经历重大事件、完成关键任务、或持续使用某项能力后才触发
  · 每章最多 1 次属性成长
  · 单项属性最高可达 5（不含义体加成）
```

**涉及文件：** `promptBuilder.js`（+10行）、`chatStore.js`（+3行）

**预估工作量：** 30 分钟

---

### 🔵 优先级 3 — 设计阶段

---

#### 方案 G：音效/氛围系统

**方向：**
```
技术方案：HTML5 Audio API
  · 环境音：雨声底噪（loop，低音量）
  · UI 音：义体激活短音、骰子滚动、选项悬停 click
  · 战斗音：攻击命中/未命中、敌人死亡

gameStore 加：
  settings: { soundEnabled: true, volume: 0.5 }

实现位置：
  · 环境音在 GameBoard onMounted 时开始播放
  · UI 音在对应事件触发时播放（sendMessage/attack/diceRoll）
```

**预估工作量：** 设计阶段，2-3 天实现

---

#### 方案 H：深潜黑客子模式

**方向：**
```
现有标记：【深潜：难度DC|需要成功轮次|奖励描述】
现有组件：NetrunPanel（已有基本 UI）

扩展方向：
  · 深潜时隐藏 ChoicePanel，NetrunPanel 独占中间区域
  · 多轮 tech 检定，每轮显示进度条
  · 成功：获得数据/信用点/线索
  · 失败：触发警报/ICE 反击/敌人增援
  · 视觉：绿色终端文字效果、代码雨背景
```

**预估工作量：** 设计阶段，1 天实现

---

## 执行优先级矩阵

| 方案 | 工作量 | 影响范围 | 建议顺序 |
|------|--------|----------|----------|
| A — 死亡机制 / Bad End | 半天 | 核心玩法 | **下一步** |
| B — 人性隐藏 + 赛博精神病 | 2-3h | 核心玩法 | **下一步** |
| C — 选项门控 | 1h | 体验增强 | A/B 之后 |
| D — DiceRoller 回写 | 15min | Bug 修复 | 随时可做 |
| E — NPC 关系 | 1.5h | 体验增强 | C 之后 |
| F — 属性成长 | 30min | 体验增强 | E 之后 |
| G — 音效 | 2-3d | 氛围 | 独立开发 |
| H — 深潜扩展 | 1d | 子模式 | 独立开发 |

---

## 文件索引（v0.2.0）

```
E:\work\openclaw\ww\cyberpunk-rpg\cyberpunk\
├── proxy.js
├── package.json
├── index.html
├── vite.config.js
├── src/
│   ├── main.js
│   ├── App.vue
│   ├── router/index.js
│   ├── types/game.ts                         ← ♻️ 新增 OptionAnnotation, SceneAnnotation
│   ├── styles/
│   │   ├── variables.scss
│   │   └── global.scss
│   ├── stores/
│   │   ├── gameStore.js
│   │   ├── characterStore.js
│   │   ├── implantStore.js
│   │   ├── chatStore.js                      ← ♻️ typingComplete, scene case, HP=0 guard
│   │   └── worldStore.js                     ← ♻️ currentScene, setScene()
│   ├── services/
│   │   ├── aiService.js
│   │   ├── diceService.js
│   │   ├── promptBuilder.js                  ← ♻️ 选项/场景解析 + ADV System Prompt
│   │   ├── combatService.js
│   │   └── saveService.js
│   └── components/
│       ├── home/HomePage.vue
│       ├── setup/SetupWizard.vue             ← ♻️ ATTR_MAX 5→3
│       ├── game/
│       │   ├── GameBoard.vue                 ← ♻️ 重写单栏 ADV 布局
│       │   ├── SceneView.vue                 ← 🆕
│       │   ├── MessageBox.vue                ← 🆕
│       │   ├── ChoicePanel.vue               ← 🆕
│       │   ├── MenuOverlay.vue               ← 🆕
│       │   ├── CombatPanel.vue               ← ♻️ HP=0 guard
│       │   ├── NetrunPanel.vue               ← 保留
│       │   ├── DiceRoller.vue
│       │   ├── SaveManager.vue
│       │   ├── ImplantReplaceModal.vue
│       │   ├── InputPanel.vue                ← 保留
│       │   ├── ChatPanel.vue                 ← 保留（不再被引用）
│       │   ├── CharacterSheet.vue            ← 保留（不再被引用）
│       │   ├── ImplantSlot.vue               ← 保留（不再被引用）
│       │   ├── InventoryPanel.vue            ← 保留（不再被引用）
│       │   ├── MapPanel.vue                  ← 保留（不再被引用）
│       │   ├── NpcPanel.vue                  ← 保留（不再被引用）
│       │   └── WorldLog.vue                  ← 保留（不再被引用）
│       └── ui/
│           ├── HumanityBar.vue
│           ├── StatRow.vue
│           └── Modal.vue
└── docs/
    ├── DESIGN.md
    ├── ARCHITECTURE.md
    ├── BUILD.md
    ├── CHANGELOG.md
    ├── CHANGELOG_v0.1.1.md
    └── CHANGELOG_v0.2.0.md   ← 本文件
```

### 旧组件状态

以下组件源码保留但不再被 GameBoard 引用（功能已迁移至 MenuOverlay 或新组件）：

| 旧组件 | 替代方案 |
|--------|----------|
| ChatPanel | MessageBox（typewriter 叙事）+ 折叠历史 |
| CharacterSheet | MenuOverlay → 角色面板 |
| ImplantSlot | MenuOverlay → 义体面板 |
| InventoryPanel | MenuOverlay → 物品面板 |
| MapPanel | SceneView + 选项导航 |
| NpcPanel | MenuOverlay → NPC 面板 |
| WorldLog | MenuOverlay → 词条面板 |

---

## 启动方式

```
终端 1: node proxy.js          # AI 代理（端口 3001）
终端 2: npm run dev            # Vite 前端
```
