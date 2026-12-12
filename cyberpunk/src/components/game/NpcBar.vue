<script setup>
import { useWorldStore } from '@/stores/worldStore.js'
import { useChatStore } from '@/stores/chatStore.js'

const world = useWorldStore()
const chat = useChatStore()

function talkTo(npc) {
  chat.sendMessage(`与 ${npc.name} 交谈`)
}
</script>

<template>
  <div v-if="world.activeNpcs.length > 0" class="npc-bar">
    <div class="npc-header">在场人物</div>
    <div class="npc-list">
      <button
        v-for="npc in world.activeNpcs"
        :key="npc.name"
        class="npc-btn"
        @click="talkTo(npc)"
      >
        <span class="npc-icon">▸</span>
        <span class="npc-name">{{ npc.name }}</span>
        <span v-if="npc.role" class="npc-role">{{ npc.role }}</span>
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.npc-bar {
  padding: 6px 24px;
  background: rgba($bg-panel, 0.3);
  border-bottom: 1px solid rgba($slot-border, 0.2);
  flex-shrink: 0;
}

.npc-header {
  font-family: $font-mono;
  font-size: 10px;
  color: $text-dim;
  letter-spacing: 2px;
  text-transform: uppercase;
  margin-bottom: 4px;
}

.npc-list {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.npc-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  background: rgba($bg-input, 0.4);
  border: 1px solid rgba($neon-magenta, 0.15);
  border-radius: 2px;
  font-family: $font-mono;
  font-size: 11px;
  letter-spacing: 1px;
  cursor: pointer;
  color: $text-secondary;
  transition: all 0.15s;

  &:hover {
    background: rgba($neon-magenta, 0.08);
    border-color: rgba($neon-magenta, 0.3);
    .npc-name { color: $neon-magenta; }
  }
}

.npc-icon { font-size: 10px; color: $text-dim; }
.npc-name { color: $text-primary; transition: color 0.15s; }
.npc-role { font-size: 9px; color: $text-dim; }
</style>
