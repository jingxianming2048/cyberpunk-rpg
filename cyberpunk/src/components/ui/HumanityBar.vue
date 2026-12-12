<script setup>
import { useCharacterStore } from '@/stores/characterStore.js'
import { computed } from 'vue'

const character = useCharacterStore()

const pct = computed(() =>
  Math.round((character.character.humanity / character.character.maxHumanity) * 100)
)

const barColor = computed(() => {
  if (pct.value >= 80) return '#00ff66'
  if (pct.value >= 50) return '#ffe600'
  return '#ff3333'
})

const label = computed(() => {
  switch (character.humanityLevel) {
    case 'normal': return '正常'
    case 'detached': return '疏离'
    case 'unstable': return '不稳'
    case 'psycho': return '赛博精神病'
  }
})
</script>

<template>
  <div v-if="character.humanityLevel !== 'normal'" class="humanity-bar">
    <div class="hb-header">
      <span class="hb-label">人性</span>
      <span class="hb-value">{{ character.character.humanity }}/{{ character.character.maxHumanity }}</span>
    </div>
    <div class="hb-track">
      <div class="hb-fill" :style="{ width: pct + '%', background: barColor }"></div>
    </div>
    <div class="hb-status" :style="{ color: barColor }">{{ label }}</div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.humanity-bar { margin-bottom: 8px; }

.hb-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;

  .hb-label {
    font-family: $font-mono;
    font-size: 12px;
    color: $text-secondary;
  }

  .hb-value {
    font-family: $font-mono;
    font-size: 12px;
    color: $text-primary;
  }
}

.hb-track {
  height: 4px;
  background: $slot-border;
  border-radius: 2px;
  overflow: hidden;
}

.hb-fill {
  height: 100%;
  transition: width 0.5s ease, background 0.5s ease;
  border-radius: 2px;
}

.hb-status {
  font-family: $font-mono;
  font-size: 10px;
  letter-spacing: 1px;
  text-align: right;
  margin-top: 2px;
}
</style>
