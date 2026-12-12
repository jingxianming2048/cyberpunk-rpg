<script setup>
import { useGameStore } from '@/stores/gameStore.js'
import { useCharacterStore } from '@/stores/characterStore.js'
import { useChatStore } from '@/stores/chatStore.js'
import { roll } from '@/services/diceService.js'
import { computed, ref } from 'vue'

const game = useGameStore()
const character = useCharacterStore()
const chat = useChatStore()

const nr = computed(() => game.netrun)
const remaining = computed(() => nr.value.roundsTotal - nr.value.roundsCompleted)
const techBonus = computed(() => character.getCheckBonus('tech'))
const roundResults = ref([]) // 记录每轮成功/失败

function hack() {
  if (!nr.value.active || chat.isLoading) return

  const { result } = roll('d20')
  const total = result + techBonus.value
  const success = total >= nr.value.difficulty

  roundResults.value.push(success)

  if (success) {
    game.netrunProgress()
    if (remaining.value <= 1) {
      chat.sendMessage(`深潜完成（d20=${result}+${techBonus.value}=${total}，需 ≥${nr.value.difficulty}）→ ${nr.value.reward}`)
      roundResults.value = []
      game.endNetrun()
    } else {
      chat.sendMessage(`深潜进度 ${nr.value.roundsCompleted}/${nr.value.roundsTotal}（d20=${result}+${techBonus.value}=${total}）`)
    }
  } else {
    const dmg = roll('1d6').result
    character.takeDamage(dmg)
    chat.sendMessage(`ICE反击！受到 ${dmg} 点反馈伤害（d20=${result}+${techBonus.value}=${total}，需 ≥${nr.value.difficulty}）`)
    if (character.isDowned) {
      chat.addMessage('system', 'ICE把你弹出了网络…')
      roundResults.value = []
      game.endNetrun()
    }
  }
}

function abort() {
  chat.sendMessage('中断深潜，从网络退出。')
  roundResults.value = []
  game.endNetrun()
}
</script>

<template>
  <div v-if="nr.active" class="netrun-panel">
    <div class="nr-header">
      <div class="nr-left">
        <span class="nr-title">⚡ 深潜</span>
        <span class="nr-ice">ICE · DC{{ nr.difficulty }}</span>
      </div>
      <span class="nr-reward">🎯 {{ nr.reward }}</span>
    </div>

    <div class="nr-body">
      <div class="nr-track">
        <span
          v-for="i in nr.roundsTotal"
          :key="i"
          class="nr-dot"
          :class="{
            done: i <= nr.roundsCompleted,
            pending: i > nr.roundsCompleted,
            fail: roundResults[i - 1] === false && i <= nr.roundsCompleted
          }"
        ></span>
      </div>
      <span class="nr-label">{{ nr.roundsCompleted }}/{{ nr.roundsTotal }} 轮</span>
    </div>

    <div class="nr-actions">
      <button class="btn-hack" @click="hack" :disabled="chat.isLoading || character.isDowned">
        破解
        <span class="hint">技术 {{ techBonus }}</span>
      </button>
      <button class="btn-abort" @click="abort" :disabled="chat.isLoading">断开</button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.netrun-panel {
  padding: 10px 16px;
  background: rgba($neon-cyan, 0.04);
  border-top: 1px solid rgba($neon-cyan, 0.15);
  border-bottom: 1px solid rgba($neon-cyan, 0.15);
}

.nr-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.nr-left {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.nr-title {
  font-family: $font-mono;
  font-size: 13px;
  color: $neon-cyan;
  letter-spacing: 2px;
}

.nr-ice {
  font-family: $font-mono;
  font-size: 10px;
  color: $text-dim;
}

.nr-reward {
  font-family: $font-mono;
  font-size: 10px;
  color: $neon-yellow;
}

.nr-body {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.nr-track {
  flex: 1;
  display: flex;
  gap: 5px;
}

.nr-dot {
  flex: 1;
  height: 6px;
  background: $slot-border;
  border-radius: 3px;
  transition: background 0.3s;

  &.done { background: $neon-cyan; }
  &.fail { background: $neon-red; }
}

.nr-label {
  font-family: $font-mono;
  font-size: 10px;
  color: $text-dim;
  flex-shrink: 0;
}

.nr-actions {
  display: flex;
  gap: 8px;
}

.btn-hack, .btn-abort {
  padding: 5px 14px;
  font-family: $font-mono;
  font-size: 12px;
  letter-spacing: 1px;
  cursor: pointer;
  background: transparent;
  border: 1px solid;
  border-radius: 2px;
  &:disabled { opacity: 0.3; cursor: default; }
}

.btn-hack {
  border-color: $neon-cyan; color: $neon-cyan;
  &:hover:not(:disabled) { background: rgba($neon-cyan, 0.08); box-shadow: 0 0 8px rgba($neon-cyan, 0.15); }
  .hint { font-size: 9px; opacity: 0.5; margin-left: 4px; }
}

.btn-abort {
  border-color: $slot-border; color: $text-dim;
  &:hover:not(:disabled) { border-color: $text-secondary; color: $text-secondary; }
}
</style>
