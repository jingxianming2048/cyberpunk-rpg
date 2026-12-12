<script setup>
import { useWorldStore } from '@/stores/worldStore.js'
import { useGameStore } from '@/stores/gameStore.js'
import { useCharacterStore } from '@/stores/characterStore.js'
import { computed } from 'vue'

const world = useWorldStore()
const game = useGameStore()
const character = useCharacterStore()

const scene = computed(() => world.currentScene)
const sceneName = computed(() => scene.value?.name || world.world?.district || '夜之城')
const sceneDesc = computed(() => scene.value?.description || '')

const humanityLevel = computed(() => character.humanityLevel)
</script>

<template>
  <div class="scene-view" :class="{ glitch: humanityLevel === 'unstable' }">
    <div class="scene-bg">
      <div class="scanlines"></div>
      <div class="neon-glow"></div>
    </div>
    <div class="scene-overlay">
      <div class="scene-name">
        <span class="bracket">「</span>{{ sceneName }}<span class="bracket">」</span>
      </div>
      <div v-if="sceneDesc" class="scene-desc">{{ sceneDesc }}</div>
      <div class="scene-meta">
        <span v-if="game.combat.active" class="badge combat">⚔ 战斗中</span>
        <span v-if="game.netrun.active" class="badge netrun">⚡ 深潜中</span>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.scene-view {
  position: relative;
  height: 140px;
  overflow: hidden;
  flex-shrink: 0;
  border-bottom: 1px solid $slot-border;
  background: $bg-dark;

  &.glitch {
    animation: sceneGlitch 0.3s infinite;
    animation-play-state: paused;

    &:hover { animation-play-state: running; }
  }
}

.scene-bg {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 50% 80%, rgba($neon-cyan, 0.06) 0%, transparent 60%),
              radial-gradient(ellipse at 20% 20%, rgba($neon-magenta, 0.04) 0%, transparent 50%);
}

.scanlines {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 2px,
    rgba(0, 0, 0, 0.15) 2px,
    rgba(0, 0, 0, 0.15) 4px
  );
}

.neon-glow {
  position: absolute;
  bottom: 0;
  left: 10%;
  right: 10%;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba($neon-cyan, 0.3), transparent);
  box-shadow: 0 0 8px rgba($neon-cyan, 0.2);
}

.scene-overlay {
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.scene-name {
  font-family: $font-mono;
  font-size: 20px;
  color: $neon-cyan;
  letter-spacing: 3px;
  text-shadow: 0 0 12px rgba($neon-cyan, 0.3);

  .bracket {
    color: rgba($neon-cyan, 0.4);
    font-size: 18px;
  }
}

.scene-desc {
  font-size: 11px;
  color: $text-dim;
  margin-top: 6px;
  font-style: italic;
  letter-spacing: 1px;
}

.scene-meta {
  position: absolute;
  bottom: 8px;
  display: flex;
  gap: 8px;
}

.badge {
  font-family: $font-mono;
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 2px;
  letter-spacing: 1px;

  &.combat {
    border: 1px solid rgba($neon-red, 0.4);
    color: $neon-red;
    background: rgba($neon-red, 0.08);
  }

  &.netrun {
    border: 1px solid rgba($neon-yellow, 0.4);
    color: $neon-yellow;
    background: rgba($neon-yellow, 0.08);
  }
}

@keyframes sceneGlitch {
  0%, 100% { transform: translate(0); }
  20% { transform: translate(-2px, 1px); }
  40% { transform: translate(2px, -1px); }
  60% { transform: translate(-1px, 0); }
  80% { transform: translate(1px, 0); }
}
</style>
