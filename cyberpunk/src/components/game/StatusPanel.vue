<script setup>
import { useCharacterStore } from '@/stores/characterStore.js'
import { useImplantStore } from '@/stores/implantStore.js'
import { useAuthStore } from '@/stores/authStore.js'
import MusicPlayer from '../ui/MusicPlayer.vue'
import { computed } from 'vue'

const emit = defineEmits(['open-implants'])

const character = useCharacterStore()
const implant = useImplantStore()
const auth = useAuthStore()

const attr = computed(() => character.character.attributes)
const hpPct = computed(() => Math.max(0, (character.character.hp / character.character.maxHp) * 100))
const humanityPct = computed(() => (character.character.humanity / character.character.maxHumanity) * 100)
const humanityColor = computed(() => {
  if (humanityPct.value >= 80) return '#00ff66'
  if (humanityPct.value >= 50) return '#ffe600'
  return '#ff3333'
})
const humanityLabel = computed(() => {
  switch (character.humanityLevel) {
    case 'normal': return '正常'
    case 'detached': return '疏离'
    case 'unstable': return '不稳'
    case 'psycho': return '赛博精神病'
    default: return ''
  }
})

// 义体仓 8 格视图
const slotMap = computed(() => {
  const map = []
  for (const imp of implant.implants) {
    for (let s = 0; s < imp.slots; s++) {
      map.push({ implant: imp, isFirst: s === 0 })
    }
  }
  while (map.length < 8) map.push({ implant: null })
  return map.slice(0, 8)
})

const implantColors = {
  neural: '#8844cc', ocular: '#44aacc', skeletal: '#aaaaaa',
  muscular: '#cc6644', dermal: '#88aa44', arm: '#cc8844',
  leg: '#cc8844', internal: '#cc4444', experimental: '#cc44aa'
}
</script>

<template>
  <div class="status-panel">
    <!-- 角色信息 -->
    <div class="sp-section">
      <div class="sp-header">⚡ 角色</div>
      <div class="sp-name">{{ character.character.name || '无名佣兵' }}</div>

      <div class="sp-bar-row">
        <span class="sp-bar-label">HP</span>
        <div class="sp-bar-track"><div class="sp-bar-fill hp-fill" :class="{ low: hpPct < 30 }" :style="{ width: hpPct + '%' }"></div></div>
        <span class="sp-bar-num" :class="{ low: hpPct < 30 }">{{ character.character.hp }}/{{ character.character.maxHp }}</span>
      </div>

      <div class="sp-bar-row">
        <span class="sp-bar-label">人性</span>
        <div class="sp-bar-track"><div class="sp-bar-fill" :style="{ width: humanityPct + '%', background: humanityColor }"></div></div>
        <span class="sp-bar-num" :style="{ color: humanityColor }">{{ character.character.humanity }}/{{ character.character.maxHumanity }} <small>({{ humanityLabel }})</small></span>
      </div>

      <div class="sp-attrs">
        <div class="sp-attr">反射 {{ attr.reflex }}</div>
        <div class="sp-attr">肉体 {{ attr.body }}</div>
        <div class="sp-attr">技术 {{ attr.tech }}</div>
        <div class="sp-attr">街头 {{ attr.street }}</div>
      </div>
    </div>

    <!-- 义体仓 8 格 -->
    <div class="sp-section">
      <div class="sp-header">义体仓 ({{ implant.usedSlots }}/{{ implant.maxSlots }})</div>
      <div class="sp-implant-grid">
        <div
          v-for="(cell, i) in slotMap"
          :key="i"
          class="sp-slot"
          :class="{ filled: cell.implant, 'span-cont': cell.implant && !cell.isFirst }"
          :style="cell.implant ? { borderColor: implantColors[cell.implant.type] || '#555', background: (implantColors[cell.implant.type] || '#555') + '18' } : {}"
          :title="cell.implant && cell.isFirst ? cell.implant.name + ' | ' + cell.implant.effects + ' | 人性 -' + cell.implant.humanityCost : ''"
          @click="cell.implant && cell.isFirst && emit('open-implants')"
        >
          <span v-if="cell.implant && cell.isFirst">{{ cell.implant.name[0] }}</span>
          <span v-else-if="cell.implant">·</span>
        </div>
      </div>
    </div>

    <!-- 音乐播放器 -->
    <MusicPlayer />
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.status-panel {
  height: 100%;
  overflow-y: auto;
  padding: 0;
}

.sp-section {
  padding: 12px;
  border-bottom: 1px solid rgba($slot-border, 0.3);
}

.sp-header {
  font-family: $font-mono;
  font-size: 10px;
  color: $text-dim;
  letter-spacing: 2px;
  text-transform: uppercase;
  margin-bottom: 8px;
}

.sp-name {
  font-family: $font-mono;
  font-size: 14px;
  color: $neon-cyan;
  margin-bottom: 8px;
}

.sp-bar-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.sp-bar-label {
  font-family: $font-mono;
  font-size: 9px;
  color: $text-dim;
  width: 24px;
}

.sp-bar-track {
  flex: 1;
  height: 4px;
  background: $slot-border;
  border-radius: 2px;
  overflow: hidden;
}

.sp-bar-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.3s;
  &.hp-fill { background: $neon-green; }
  &.low { background: $neon-red; }
}

.sp-bar-num {
  font-family: $font-mono;
  font-size: 10px;
  color: $text-secondary;
  min-width: 60px;
  text-align: right;
  &.low { color: $neon-red; }
  small { font-size: 8px; opacity: 0.6; }
}

.sp-attrs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px 8px;
  margin-top: 8px;
}

.sp-attr {
  font-family: $font-mono;
  font-size: 11px;
  color: $text-secondary;
}

.sp-implant-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 3px;
}

.sp-slot {
  aspect-ratio: 1;
  border: 1px solid $slot-border;
  border-radius: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: $font-mono;
  font-size: 11px;
  color: $text-dim;
  transition: all 0.15s;
  cursor: default;

  &.filled { font-size: 10px; color: $text-primary; cursor: pointer; }
  &.span-cont { opacity: 0.4; }
}
</style>
