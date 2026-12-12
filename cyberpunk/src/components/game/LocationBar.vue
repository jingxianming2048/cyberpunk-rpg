<script setup>
import { useWorldStore } from '@/stores/worldStore.js'
import { useChatStore } from '@/stores/chatStore.js'
import { useGameStore } from '@/stores/gameStore.js'
import { computed } from 'vue'

const world = useWorldStore()
const chat = useChatStore()
const game = useGameStore()

const currentZone = computed(() => world.currentScene?.name || '')

// 区域过滤：有 zone 字段的只显示当前区域的，无 zone 的全部显示（兼容旧数据）
const visibleLocations = computed(() =>
  world.locations.filter(loc => !loc.zone || loc.zone === currentZone.value)
)

// NPC 对话中禁用地点跳转
const inConversation = computed(() => {
  const reversed = [...chat.messages].reverse()
  const lastDm = reversed.find(m => m.role === 'dm')
  return lastDm?.annotations?.some(a => a.type === 'npc') || false
})

const statusIcon = { available: '▸', locked: '🔒', completed: '✓' }
const statusColor = { available: '#00f0ff', locked: '#555577', completed: '#00ff66' }

function goTo(loc) {
  if (loc.status === 'locked') return
  if (game.combat.active) return
  if (game.netrun.active) return
  if (inConversation.value) return
  chat.sendMessage(`前往 ${loc.name}`)
}
</script>

<template>
  <div v-if="visibleLocations.length > 0" class="location-bar">
    <div class="loc-header">可探索地点</div>
    <div class="loc-list">
      <button
        v-for="loc in visibleLocations"
        :key="loc.name"
        class="loc-btn"
        :class="loc.status"
        :disabled="loc.status === 'locked' || game.combat.active || game.netrun.active || inConversation"
        :style="{ borderLeftColor: statusColor[loc.status] || statusColor.available }"
        @click="goTo(loc)"
      >
        <span class="loc-icon">{{ statusIcon[loc.status] }}</span>
        <span class="loc-name">{{ loc.name }}</span>
        <span class="loc-desc">{{ loc.description }}</span>
        <span v-if="loc.zone" class="loc-zone">{{ loc.zone }}</span>
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.location-bar {
  padding: 8px 24px;
  background: rgba($bg-panel, 0.5);
  border-bottom: 1px solid rgba($slot-border, 0.3);
  flex-shrink: 0;
}

.loc-header {
  font-family: $font-mono;
  font-size: 10px;
  color: $text-dim;
  letter-spacing: 2px;
  text-transform: uppercase;
  margin-bottom: 6px;
}

.loc-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.loc-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: rgba($bg-input, 0.4);
  border: none;
  border-left: 2px solid;
  border-radius: 1px;
  font-family: $font-mono;
  font-size: 11px;
  letter-spacing: 1px;
  cursor: pointer;
  transition: all 0.15s;
  color: $text-secondary;

  &:hover:not(:disabled) {
    background: rgba($neon-cyan, 0.06);
    .loc-name { color: $neon-cyan; }
  }

  &:disabled {
    opacity: 0.4;
    cursor: default;
  }

  &.completed {
    opacity: 0.6;
    .loc-name { color: $neon-green; }
  }
}

.loc-icon { font-size: 10px; flex-shrink: 0; }
.loc-name { color: $text-primary; transition: color 0.15s; }

.loc-desc {
  font-size: 9px;
  color: $text-dim;
  font-family: $font-body;
  letter-spacing: 0;
  flex: 1;
}

.loc-zone {
  font-size: 8px;
  color: $text-dim;
  font-family: $font-mono;
  opacity: 0.5;
}
</style>
