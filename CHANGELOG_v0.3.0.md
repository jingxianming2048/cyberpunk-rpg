# 版本记录 v0.3.0 — 玩法打磨

> 日期：2026-06-10 12:19 GMT+8 | 构建：✅ 82 modules, 0 errors  
> 来源：`problem 2.md` 6 条游玩反馈

---

## 概述

v0.2.0 ADV 重构骨架搭好后首次实机游玩。6 条反馈全部确认为真实问题，本轮全部修复。

---

## ✅ 本版变更

---

### 1. 属性分配策略化

**问题：** 4 自由点 + 上限 3 + 起始 2 = 四项全部 2→3，零取舍。

**修复：** `SetupWizard.vue` · `FREE_POINTS: 4 → 2`

```js
const FREE_POINTS = 2  // 旧值 4
```

**效果：** 起始全 2，最多两项到 3（专精型），或全部保留 2 等待义体提升（均衡型）。建角色时必须有策略取舍。

---

### 2. 开局自动场景触发

**问题：** 进入游戏后显示"系统在线，等待 DM 叙事开始…"，没有叙事、没有选项。

**修复：** `SetupWizard.vue` · `startGame()` 尾部，4 种出身各一套写死开场。

```js
// router.push('/game') 之前注入开场消息：
const hooks = {
  '街头小子': {
    text: `雨水顺着生锈的防火梯滴下来...`,
    choices: ['去维克多的诊所', '查看通讯器消息', '沿着巷子往深处走']
  },
  '公司狗': {
    text: `写字楼的空调外机在头顶嗡嗡作响...`, 
    choices: ['去附近的义体诊所', '联系以前的人脉', '找个地方过夜']
  },
  '流浪者': {
    text: `越野摩托的引擎在…边缘熄了火...`,
    choices: ['进城找落脚点', '先去黑市打听消息', '在城外废弃仓库扎营']
  },
  '拾荒黑客': {
    text: `地下数据中心的应急灯在头顶闪烁...`,
    choices: ['完成下载再撤离', '立刻拔线离开', '上传一个反向追踪脚本']
  }
}
chat.addMessage('dm', hook.text, [
  { type: 'option', choices: hook.choices },
  { type: 'scene', name: district, description: '...' }
])
```

**设计决策：** 不用 AI 生成开场——第一印象不能赌网络延迟和 AI 稳定性。4 套写死 hook 确保 100% 可靠。进入游戏即有叙事 + 场景 + 3 个可点击选项。

---

### 3. 战斗敌人自动反击

**问题：** 敌人只在 "AI 发检定标记 + 玩家检定失败" 时才攻击。大多数战斗回合玩家无伤。

**修复：** `CombatPanel.vue` · `attack()` 重写为完整回合制。

```js
function attack() {
  // ─ 1. 玩家攻击 ─
  const playerResult = playerAttack(player, enemy, weaponDamage)
  if (playerResult.hit) {
    game.updateEnemyHp(Math.max(0, enemy.hp - playerResult.damageRoll))
    if (newHp <= 0) { /* 战斗结束 */ return }
  }

  // ─ 2. 敌人自动反击（新增） ─
  const enemyResult = enemyAttack(enemy, player)
  if (enemyResult.hit) {
    const dmg = character.takeDamage(enemyResult.reduced)
    if (dmg.currentHp <= 0) { character.markDowned() }
  }

  // ─ 3. 完整回合摘要发 AI ─
  chat.sendMessage(lines.join('\n'))
}
```

**联动清理：**
- `DiceRoller.vue`：移除 `enemyAttack()` 调用和 `useGameStore` 依赖。DiceRoller 回归纯技能检定。
- `promptBuilder.js` 规则 13：追加 "敌人每回合自动反击，不要用【检定】标记来模拟敌人攻击"。

**效果：** 每次攻击 = 玩家回合 + 敌人回合。战斗有来有回。护甲减伤每次都生效。

---

### 4. HP 全局持久显示

**问题：** HP 只在 CombatPanel 里显示，非战斗时不可见。

**修复：** `GameBoard.vue` · 底部状态栏加 HP 条。

```
旧：⚡ 章节目标          | €$0 | 声望 0 | 轮 0 | [💾] [≡ 菜单]
新：⚡ 章节目标 | HP ████ 18/20 | €$0 | 声望 0 | 轮 0 | [💾] [≡ 菜单]
```

**模板：**
```vue
<div class="footer-center">
  <div class="footer-hp" :class="{ low: hp < maxHp * 0.3 }">
    <span class="hp-label">HP</span>
    <div class="hp-track-sm">
      <div class="hp-fill-sm" :style="{ width: (hp/maxHp*100) + '%' }"></div>
    </div>
    <span class="hp-num">{{ hp }}/{{ maxHp }}</span>
  </div>
</div>
```

**效果：** HP 始终在底部栏中央可见，<30% 变红。非战斗事件（摔伤、中毒、义体手术）导致的 HP 变化立即可见。

---

### 5. 选项缺失兜底

**问题：** AI 偶尔回复不带 `【选项】` 标记，ChoicePanel 空着，玩家只能打字。

**修复：** `chatStore.js` · `dmResponds()` 追加兜底逻辑。

```js
// AI 没给选项且没给检定 → 根据状态自动补充
if (!annotations.find(a => a.type === 'option') && 
    !annotations.find(a => a.type === 'check')) {
  let fallbackChoices = []
  if (game.combat.active) {
    fallbackChoices = ['继续攻击', '尝试防御', '寻找掩护']
  } else if (character.hp < character.maxHp * 0.3) {
    fallbackChoices = ['寻找医疗帮助', '谨慎前进', '原地休息']
  } else {
    fallbackChoices = ['继续前进', '观察周围', '检查装备']
  }
  annotations.push({ type: 'option', choices: fallbackChoices })
}
```

**效果：** 无论 AI 表现如何，玩家永远有点击选项。战斗中给战斗选项，残血给治疗选项，默认给探索选项。

---

### 6. 地图导航恢复

**问题：** ADV 重构后移除了 MapPanel。场景系统太抽象，缺乏空间探索感。

**修复：** 新建 `LocationBar.vue` + 集成到 `GameBoard.vue`。

**新组件：** `src/components/game/LocationBar.vue`

```
┌────────────────────────────────────┐
│         SceneView                  │
├────────────────────────────────────┤
│  可探索地点                         │  ← 🆕 LocationBar
│  ▸ 维克多诊所    🟢                │
│  ▸ 黑市入口      🟢                │
│    废品站        🔒                │
│    企业前哨      🔒                │
├────────────────────────────────────┤
│  MessageBox / CombatPanel / ...    │
└────────────────────────────────────┘
```

**功能：**
- 读取 `worldStore.locations`（来自 `【地点】` 标记）
- 竖向列表，按状态着色：available(青) / locked(灰+🔒) / completed(绿+✓)
- 点击 available 地点 → `chat.sendMessage('前往 XX')`
- locked 地点 disabled，不可点击

**System Prompt 规则 12 更新：**
```
地点列表是玩家探索世界的核心方式——确保有2~4个地点，
并在叙事中提及这些地点的存在。
```

**GameBoard 布局：**
```vue
<SceneView />
<LocationBar />        <!-- 🆕 SceneView 下方紧接 -->
<div class="adv-main">
  <MessageBox />
  <CombatPanel />
  <NetrunPanel />
  <ChoicePanel />
  <InputPanel />
</div>
```

---

## 📁 文件变更清单

| 文件 | 操作 | 说明 |
|------|------|------|
| `SetupWizard.vue` | ♻️ | FREE_POINTS 4→2；startGame() 尾部追加 4 出身开场 hook |
| `chatStore.js` | ♻️ | dmResponds() 追加选项缺失兜底（3 种场景各 3 个选项） |
| `GameBoard.vue` | ♻️ | 底部栏加 HP 条（footer-center）；集成 LocationBar |
| `LocationBar.vue` | 🆕 | 竖向地点栏：status 着色、点击导航 |
| `CombatPanel.vue` | ♻️ | attack() 重写：玩家攻击 + 敌人自动反击 = 完整回合 |
| `DiceRoller.vue` | ♻️ | 移除 enemyAttack 调用和 useGameStore 依赖，回归纯检定 |
| `promptBuilder.js` | ♻️ | 规则 12 强调地点导航；规则 13 追加敌人自动反击说明 |

---

## 🗂️ 当前文件索引

```
src/
├── main.js
├── App.vue
├── router/index.js
├── types/game.ts
├── styles/
│   ├── variables.scss
│   └── global.scss
├── stores/
│   ├── gameStore.js
│   ├── characterStore.js       ← deathCountdown/traumas/revive
│   ├── implantStore.js
│   ├── chatStore.js            ← 选项兜底 + checkpoint
│   └── worldStore.js           ← currentScene + NPC关系
├── services/
│   ├── aiService.js
│   ├── diceService.js
│   ├── promptBuilder.js        ← ADV prompt + 21条规则
│   ├── combatService.js
│   └── saveService.js
└── components/
    ├── home/HomePage.vue
    ├── setup/SetupWizard.vue    ← FREE_POINTS=2 + 开场hook
    ├── game/
    │   ├── GameBoard.vue        ← ADV布局 + HP条 + LocationBar
    │   ├── SceneView.vue
    │   ├── LocationBar.vue      ← 🆕 地点导航
    │   ├── MessageBox.vue       ← typewriter
    │   ├── ChoicePanel.vue      ← 选项门控 + 点击
    │   ├── CombatPanel.vue      ← 完整回合制
    │   ├── NetrunPanel.vue
    │   ├── DiceRoller.vue       ← 纯检定
    │   ├── MenuOverlay.vue
    │   ├── BadEndScreen.vue
    │   ├── HumanGlitch.vue
    │   ├── SaveManager.vue
    │   ├── ImplantReplaceModal.vue
    │   ├── InputPanel.vue
    │   ├── ChatPanel.vue        ← 废弃
    │   ├── CharacterSheet.vue   ← 废弃
    │   ├── ImplantSlot.vue      ← 废弃
    │   ├── InventoryPanel.vue   ← 废弃
    │   ├── MapPanel.vue         ← 废弃
    │   ├── NpcPanel.vue         ← 废弃
    │   └── WorldLog.vue         ← 废弃
    └── ui/
        ├── HumanityBar.vue      ← 正常时隐藏
        ├── StatRow.vue
        └── Modal.vue
```

---

## 启动方式

```
终端 1: node proxy.js          # AI 代理（端口 3001）
终端 2: npm run dev            # Vite 前端
```

---

## 已知剩余缺口

| # | 问题 | 备注 |
|---|------|------|
| — | `【属性成长】` 上限 5 未在前端检查 | characterStore.updateAttribute 无上限校验 |
| — | 战斗「防御」指令未实现 | ChoicePanel 兜底选项有"尝试防御"但无实际效果 |
| — | 深潜子模式未扩展 | NetrunPanel 有基础 UI，AI 可触发但体验浅 |
| — | 音效系统 | 设计阶段 |
