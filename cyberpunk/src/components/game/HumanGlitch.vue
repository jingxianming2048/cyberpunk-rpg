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
      <template v-if="glitchIntensity === 'low'">
        <div class="glitch-corner top-left"></div>
        <div class="glitch-corner bottom-right"></div>
      </template>

      <!-- 不稳: 全屏扫描线 + 闪烁 -->
      <template v-if="glitchIntensity === 'medium'">
        <div class="glitch-scanlines"></div>
        <div class="glitch-flicker"></div>
      </template>

      <!-- 精神病: 红色脉冲 + 噪点 -->
      <template v-if="glitchIntensity === 'high'">
        <div class="glitch-red"></div>
        <div class="glitch-noise"></div>
      </template>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.glitch-overlay {
  position: fixed; inset: 0; pointer-events: none; z-index: 50;
}

// ── Low: 边角 ──
.glitch-corner {
  position: absolute;
  width: 80px; height: 50px;
  border: 1px solid rgba($neon-cyan, 0.12);
  &.top-left { top: 12px; left: 12px; border-right: 0; border-bottom: 0; }
  &.bottom-right { bottom: 12px; right: 12px; border-left: 0; border-top: 0; }
}

// ── Medium: 扫描线 + 闪烁 ──
.glitch-scanlines {
  position: absolute; inset: 0;
  background: repeating-linear-gradient(
    0deg, transparent, transparent 2px,
    rgba(0, 0, 0, 0.06) 2px, rgba(0, 0, 0, 0.06) 4px
  );
}

.glitch-flicker {
  position: absolute; inset: 0;
  background: rgba($neon-cyan, 0.015);
  animation: flicker 3s infinite steps(1);
}

// ── High: 红色 + 噪点 ──
.glitch-red {
  position: absolute; inset: 0;
  background: rgba($neon-red, 0.04);
  animation: redPulse 1.5s infinite;
}

.glitch-noise {
  position: absolute; inset: 0;
  opacity: 0.02;
  background: repeating-conic-gradient(
    rgba(255,255,255,0.1) 0% 25%,
    transparent 0% 50%
  ) 0 0 / 4px 4px;
}

@keyframes flicker {
  0%, 100% { opacity: 0; }
  50% { opacity: 1; }
}

@keyframes redPulse {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 1; }
}
</style>
