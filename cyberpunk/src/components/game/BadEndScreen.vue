<script setup>
import { useCharacterStore } from '@/stores/characterStore.js'
import { useGameStore } from '@/stores/gameStore.js'
import { computed } from 'vue'

const emit = defineEmits(['close', 'checkpoint', 'title'])
const props = defineProps({ visible: Boolean })

const character = useCharacterStore()
const game = useGameStore()

const deathNarrative = computed(() => {
  if (character.character.humanity <= 0) {
    return `霓虹灯最后一次闪烁。你不再是人了。
那些金属和电路完成了接管。
街头会流传一个新的名字——但不是你的。`
  }
  return `雨水冲刷着你的身体，霓虹灯在越来越模糊的视线中变成一片光晕。
最后一个念头：${character.character.background === '公司狗' ? '合同还没到期' : '欠的债还没还'}。`
})
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="badend-overlay">
      <div class="badend-box">
        <div class="badend-title">BAD END</div>
        <p class="badend-text">{{ deathNarrative }}</p>
        <div class="badend-stats">
          <span>存活 {{ game.turn }} 轮</span>
          <span>声望 {{ character.character.streetCred }}</span>
        </div>
        <div class="badend-actions">
          <button @click="$emit('checkpoint')">回到上一个选择点</button>
          <button @click="$emit('close')">加载存档</button>
          <button @click="$emit('title')">返回标题</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.badend-overlay {
  position: fixed; inset: 0;
  background: rgba(0, 0, 0, 0.92);
  z-index: 300;
  display: flex; align-items: center; justify-content: center;
  animation: badendFadeIn 1.5s ease;
}

.badend-box {
  text-align: center; max-width: 500px; padding: 40px;
}

.badend-title {
  font-family: $font-mono; font-size: 28px; color: $neon-red;
  letter-spacing: 8px; margin-bottom: 24px;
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
