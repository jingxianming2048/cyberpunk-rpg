# 版本记录 v0.1.1

> 日期：2026-06-09 21:54 GMT+8 | 构建：✅ 84 modules, 0 errors | 31 源文件

---

## 本版变更（相对 v0.1.0）

### 新增功能

| 功能 | 涉及文件 | 说明 |
|------|----------|------|
| **义体替换** | `ImplantReplaceModal.vue`、`chatStore.js` | 槽位满时弹出选择列表，列出所有已装义体，选择卸载后自动装新义体。仅当旧义体槽位 ≥ 新义体槽位时可选，否则按钮灰掉 |
| **NPC 系统** | `NpcPanel.vue`、`worldStore.js`、`promptBuilder.js`、`chatStore.js` | `【NPC：名称\|身份\|位置\|印象】` 标记 → `worldStore.knownNpcs` → 左侧栏按最近相遇排序展示。重复 NPC 自动合并更新 |
| **章节完成** | `promptBuilder.js`、`chatStore.js` | `【章节完成】` 标记 → 清空 `chapterGoal` + `locations`，system 消息"章节完成。" |
| **装备武器** | `characterStore.js`、`CombatPanel.vue` | `equippedWeapon` 独立 ref + `equipWeapon()` 方法。CombatPanel 优先读已装备武器，其次背包中第一个武器，都没有则"徒手" |
| **战斗面板升级** | `CombatPanel.vue` | 新增玩家HP条（绿色，<30%变红）、护甲显示、武器名称标签 |
| **上下文策略** | `chatStore.js` | `sendMessage` 改为保留首条消息 + 最近30条，避免重复 |
| **System Prompt** | `promptBuilder.js` | 规则从13条扩至14条：声望效果（0-2/3-5/6+分级）、NPC规则、章节管理。Prompt 中增加 HP/护甲/信用点/声望值注入。义体列表显示主动激活信息 |

### 架构优化

| 优化 | 说明 |
|------|------|
| `pendingImplant` 模式 | chatStore 新增待处理义体状态，触发替换弹窗。取消/确认后清空。不持久化（UI瞬态） |
| combatService 伤害 | `takeDamage` 返回 `{ raw, reduced, armor }` 结构，前端可展示完整减伤过程 |

---

## 🔴 当前剩余缺口

### 缺口 1：DiceRoller 结果不回写对话

**位置**：`src/components/game/DiceRoller.vue` → `close()` 函数

**现状**
```js
function close() {
  visible.value = false
  currentCheck.value = null
}
```

**问题**：检定结果（`rollResult`）只在弹窗中显示，关闭后消失。AI 无法引用"上次反射检定18，DC15，成功"，玩家也无法回顾。

**修复方案**
```js
function close() {
  if (rollResult.value && currentCheck.value) {
    const bonus = character.getCheckBonus(currentCheck.value.attribute)
    const label = attrLabels[currentCheck.value.attribute]
    chat.addMessage('system',
      `【检定】${label}：d20=${rollResult.value.rolled} + ${bonus} = ${rollResult.value.total}，DC ${currentCheck.value.dc} → ${rollResult.value.success ? '成功' : '失败'}`
    )
  }
  visible.value = false
  currentCheck.value = null
  rollResult.value = null
}
```

**改动量**：`DiceRoller.vue` 加 5 行


### 缺口 2：物品栏无交互

**位置**：`src/components/game/InventoryPanel.vue`

**现状**：纯展示——consumable 只能看不能用，weapon 只能看不能装备。

**问题**：AI 给的兴奋剂无法主动注射，军用步枪无法主动装备。

**修复方案**
```
每件物品加按钮：
  · consumable → [使用] → character.removeItem(id,1) + chat.sendMessage("使用了 [物品名]")
  · weapon → [装备] → character.equipWeapon(id) → 按钮变为"已装备(绿)"
  · tool/key → [使用] → chat.sendMessage("使用了 [物品名]") → AI处理剧情
  · misc → 无按钮
```

**改动量**：`InventoryPanel.vue` 约 30 行


### 缺口 3：敌人攻击不经过护甲减伤

**位置**：`src/services/combatService.js` → `enemyAttack()`

**现状**
```js
export function enemyAttack(enemy, player) {
  // ...
  const damageRoll = roll(enemy.damage || '1d6')
  return { hit: true, damage: damageRoll.result, ... }
}
```

**问题**：敌人攻击结果没有经过 `player.armor` 减伤。CombatPanel 显示护甲值但从未生效。

**修复方案**
```js
export function enemyAttack(enemy, player) {
  // ...
  const rawDamage = roll(enemy.damage || '1d6').result
  const reduced = Math.max(0, rawDamage - (player.armor || 0))
  return {
    hit: true,
    raw: rawDamage,
    reduced,
    armor: player.armor,
    message: `敌人造成 ${rawDamage} 点伤害${player.armor > 0 ? `（护甲减伤 ${player.armor}，实际 ${reduced}）` : ''}`
  }
}
```

**改动量**：`combatService.js` 约 8 行


## 文件索引

```
E:\work\openclaw\ww\cyberpunk-rpg\cyberpunk\
├── proxy.js                          # AI 代理（启动：node proxy.js）
├── package.json
├── index.html
├── src/
│   ├── main.js
│   ├── App.vue
│   ├── router/index.js
│   ├── types/game.ts
│   ├── styles/
│   │   ├── variables.scss
│   │   └── global.scss
│   ├── stores/ (5个)
│   ├── services/ (5个)
│   └── components/ (16个)
└── docs/
    ├── DESIGN.md
    ├── ARCHITECTURE.md
    ├── BUILD.md
    ├── CHANGELOG.md        ← v0.1.0 全量记录
    └── CHANGELOG_v0.1.1.md ← 本文件
```
