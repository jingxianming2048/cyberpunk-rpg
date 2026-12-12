<script setup>
import { useGameStore } from '@/stores/gameStore.js'
import { useCharacterStore } from '@/stores/characterStore.js'
import { useChatStore } from '@/stores/chatStore.js'
import { playerAttack, enemyAttack } from '@/services/combatService.js'
import { computed, ref, watch } from 'vue'

const game = useGameStore()
const character = useCharacterStore()
const chat = useChatStore()

const defending = ref(false)
const approaching = ref(false)

const enemy = computed(() => game.combat.enemy)
const player = computed(() => character.character)
const playerHpPct = computed(() =>
  Math.max(0, (player.value.hp / player.value.maxHp) * 100)
)
const playerHpLow = computed(() => playerHpPct.value < 30)
const isDowned = computed(() => character.isDowned)

function getWeaponDamage() {
  if (character.equippedWeapon?.damage) return character.equippedWeapon.damage
  const weapon = player.value.items.find(i => i.type === 'weapon')
  return weapon?.damage || null
}

function getWeaponLabel() {
  if (character.equippedWeapon) return character.equippedWeapon.name
  const w = player.value.items.find(i => i.type === 'weapon')
  return w ? w.name : '徒手'
}

const isRangedWeapon = computed(() => {
  const w = character.equippedWeapon || player.value.items.find(i => i.type === 'weapon')
  return w?.damage && (w.name.includes('枪') || w.name.includes('步枪') || w.name.includes('狙击'))
})

// 监听检定结果系统消息，判断拉近距离是否成功
watch(() => chat.messages.length, () => {
  if (!approaching.value || !enemy.value) return
  const last = chat.messages[chat.messages.length - 1]
  if (last?.role === 'system' && last.content.includes('检定结果') && last.content.includes('反射') && last.content.includes('DC12')) {
    if (last.content.includes('成功')) {
      game.combat.enemy.distance = '近战'
    }
    approaching.value = false
  }
})

function approachEnemy() {
  if (!enemy.value || approaching.value || isDowned.value) return
  approaching.value = true
  chat.sendMessage(`试图拉近与 ${enemy.value.name} 的距离`)
}

function attack() {
  if (!enemy.value || enemy.value.hp <= 0 || isDowned.value) return

  const dist = enemy.value.distance || '近战'
  if (dist === '远程' && !approaching.value) {
    chat.sendMessage(`距离太远无法攻击 — 需要先拉近距离`)
    return
  }

  const playerResult = playerAttack(player.value, enemy.value, getWeaponDamage(), isRangedWeapon.value)
  const lines = []

  if (playerResult.needsApproach) {
    lines.push(`距离太远，需要先拉近距离（反射 DC12）`)
    chat.sendMessage(lines.join('\n'))
    return
  }

  if (playerResult.hit) {
    const newHp = Math.max(0, enemy.value.hp - playerResult.damageRoll)
    game.updateEnemyHp(newHp)
    lines.push(`▶ 你攻击 ${enemy.value.name} — ${playerResult.message}`)

    if (newHp <= 0) {
      lines.push(`${enemy.value.name} 被击败了！`)
      chat.sendMessage(lines.join('\n'))
      return
    }
  } else {
    lines.push(`▶ 你攻击 ${enemy.value.name} — ${playerResult.message}`)
  }

  // 敌人反击
  if (defending.value) {
    defending.value = false
    character.character.armor -= 2
    lines.push('◀ 你挡住了敌人的攻击')
  } else {
    const enemyResult = enemyAttack(enemy.value, player.value)
    if (enemyResult.hit) {
      const dmgResult = character.takeDamage(enemyResult.reduced)
      lines.push(`◀ ${enemyResult.message}`)
      if (dmgResult.currentHp <= 0) {
        lines.push('你倒下了…')
        character.markDowned()
      }
    } else {
      lines.push(`◀ ${enemyResult.message}`)
    }
  }

  chat.sendMessage(lines.join('\n'))
}

function defend() {
  if (!enemy.value || enemy.value.hp <= 0 || isDowned.value || defending.value) return
  defending.value = true
  character.character.armor += 2
  chat.sendMessage('采取防御姿态，护甲临时 +2')
}

function flee() {
  chat.sendMessage(`试图逃离战斗`)
}
</script>

<template>
  <div v-if="game.combat.active && enemy" class="combat-panel">
    <div class="player-bar">
      <div class="bar-info">
        <span class="bar-name">{{ player.name || '你' }}</span>
        <span v-if="player.armor > 0" class="bar-armor">护甲 {{ player.armor }}</span>
        <span v-if="defending" class="bar-armor defending">防御中</span>
      </div>
      <div class="hp-track">
        <div class="hp-fill player-fill" :class="{ low: playerHpLow }" :style="{ width: playerHpPct + '%' }"></div>
      </div>
      <span class="hp-text" :class="{ low: playerHpLow }">
        {{ isDowned ? '倒地' : `${player.hp}/${player.maxHp}` }}
      </span>
    </div>

    <div class="enemy-bar">
      <div class="bar-info">
        <span class="bar-name enemy-name">{{ enemy.name }}</span>
        <span class="bar-ac">AC {{ enemy.ac }}</span>
        <span class="bar-distance">{{ enemy.distance || '近战' }}</span>
      </div>
      <div class="hp-track">
        <div class="hp-fill enemy-fill" :style="{ width: Math.max(0, (enemy.hp / enemy.maxHp) * 100) + '%' }"></div>
      </div>
      <span class="hp-text">{{ enemy.hp }}/{{ enemy.maxHp }}</span>
    </div>

    <div class="combat-actions">
      <button v-if="(enemy.distance || '近战') === '远程' && !approaching" class="btn-approach" @click="approachEnemy" :disabled="chat.isLoading || isDowned || approaching">
        拉近距离
      </button>
      <button v-if="(enemy.distance || '近战') === '远程' && approaching" class="btn-approach waiting" disabled>
        拉近距离中…
      </button>
      <button class="btn-attack" @click="attack" :disabled="chat.isLoading || isDowned || (enemy && enemy.hp <= 0) || ((enemy.distance || '近战') === '远程')">
        攻击
        <span class="dmg-hint">{{ getWeaponLabel() }}</span>
      </button>
      <button class="btn-defend" @click="defend" :disabled="chat.isLoading || isDowned || (enemy && enemy.hp <= 0) || defending">
        防御
      </button>
      <button class="btn-flee" @click="flee" :disabled="chat.isLoading">逃跑</button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.combat-panel {
  padding: 10px 16px;
  background: rgba($neon-red, 0.06);
  border-top: 1px solid rgba($neon-red, 0.2);
  border-bottom: 1px solid rgba($neon-red, 0.2);
}

.bar-info { display: flex; align-items: baseline; gap: 6px; min-width: 100px; }
.bar-name { font-family: $font-mono; font-size: 13px; }
.bar-ac, .bar-armor, .bar-distance { font-size: 10px; color: $text-dim; font-family: $font-mono; }
.bar-distance { color: $neon-yellow; }
.bar-armor.defending { color: $neon-cyan; }

.hp-track { flex: 1; height: 6px; background: $slot-border; border-radius: 3px; overflow: hidden; }
.hp-fill { height: 100%; border-radius: 3px; transition: width 0.3s ease; }
.hp-text { font-family: $font-mono; font-size: 11px; color: $text-secondary; min-width: 50px; text-align: right; }
.hp-text.low { color: $neon-red; }

.player-bar {
  display: flex; align-items: center; gap: 10px;
  margin-bottom: 10px; padding-bottom: 8px;
  border-bottom: 1px solid rgba($slot-border, 0.5);
  .bar-name { color: $neon-green; }
  .player-fill { background: $neon-green; }
  .player-fill.low { background: $neon-red; }
}

.enemy-bar {
  display: flex; align-items: center; gap: 10px;
  .enemy-name { color: $neon-red; }
  .enemy-fill { background: $neon-red; }
}

.combat-actions { display: flex; gap: 8px; margin-top: 8px; }

.btn-attack, .btn-defend, .btn-flee, .btn-approach {
  padding: 5px 14px; font-family: $font-mono; font-size: 12px;
  letter-spacing: 1px; cursor: pointer;
  background: transparent; border: 1px solid; border-radius: 2px;
  &:disabled { opacity: 0.3; cursor: default; }
}

.btn-attack {
  border-color: $neon-red; color: $neon-red;
  &:hover:not(:disabled) { background: rgba($neon-red, 0.1); box-shadow: 0 0 8px rgba($neon-red, 0.15); }
  .dmg-hint { font-size: 9px; opacity: 0.5; margin-left: 4px; }
}

.btn-defend {
  border-color: $neon-cyan; color: $neon-cyan;
  &:hover:not(:disabled) { background: rgba($neon-cyan, 0.08); box-shadow: 0 0 8px rgba($neon-cyan, 0.15); }
}

.btn-approach {
  border-color: $neon-yellow; color: $neon-yellow;
  &:hover:not(:disabled) { background: rgba($neon-yellow, 0.08); box-shadow: 0 0 8px rgba($neon-yellow, 0.15); }
  &.waiting { opacity: 0.6; animation: pulse 1s infinite alternate; }
}

.btn-flee {
  border-color: $slot-border; color: $text-dim;
  &:hover:not(:disabled) { border-color: $text-secondary; color: $text-secondary; }
}

@keyframes pulse {
  from { opacity: 0.4; }
  to { opacity: 0.9; }
}
</style>
