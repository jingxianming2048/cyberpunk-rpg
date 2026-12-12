<script setup>
import { useChatStore } from '@/stores/chatStore.js'
import { computed, ref } from 'vue'

const chat = useChatStore()
const expanded = ref(false)

const recent = computed(() =>
  [...chat.messages].reverse().slice(0, expanded.value ? 50 : 8).reverse()
)

const roleIcon = { player: '▶', dm: '■', system: '◆' }
const roleColor = { player: '#00f0ff', dm: '#ff00ff', system: '#ffe600' }

function truncate(text, max = 40) {
  return text.length > max ? text.slice(0, max) + '…' : text
}
</script>

<template>
  <Teleport to="body">
    <Transition name="log-expand">
      <div v-if="expanded" class="log-backdrop" @click="expanded = false"></div>
    </Transition>
    <div v-if="recent.length > 0" class="message-log" :class="{ expanded }" @click="!expanded && (expanded = true)">
      <div class="log-header">
        消息记录
        <button v-if="expanded" class="log-close" @click.stop="expanded = false">✕</button>
      </div>
      <div class="log-list">
        <div v-for="msg in recent" :key="msg.id" class="log-item">
          <span class="log-icon" :style="{ color: roleColor[msg.role] }">
            {{ roleIcon[msg.role] }}
          </span>
          <span class="log-text">{{ expanded ? msg.content : truncate(msg.content) }}</span>
          <span v-if="expanded" class="log-time">{{ new Date(msg.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }}</span>
        </div>
      </div>
      <div v-if="!expanded" class="log-hint">点击展开</div>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.log-backdrop {
  position: fixed;
  inset: 0;
  z-index: 150;
}

.message-log {
  position: fixed;
  bottom: 32px;
  right: 8px;
  width: 200px;
  max-height: 140px;
  background: rgba($bg-panel, 0.88);
  border: 1px solid rgba($slot-border, 0.5);
  border-radius: 3px;
  padding: 6px 8px;
  z-index: 40;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: all 0.3s ease;

  &:hover { border-color: rgba($neon-cyan, 0.3); }

  &.expanded {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    width: 320px;
    max-height: 100vh;
    background: rgba($bg-panel, 0.96);
    border-left: 1px solid $slot-border;
    border-right: none;
    border-top: none;
    border-bottom: none;
    border-radius: 0;
    padding: 16px;
    z-index: 160;
    cursor: default;
  }
}

.log-header {
  font-family: $font-mono;
  font-size: 9px;
  color: $text-dim;
  letter-spacing: 1px;
  margin-bottom: 4px;
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;

  .expanded & {
    font-size: 12px;
    color: $neon-cyan;
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid rgba($slot-border, 0.4);
  }
}

.log-close {
  background: transparent;
  border: 1px solid $slot-border;
  color: $text-dim;
  font-size: 12px;
  padding: 2px 8px;
  cursor: pointer;
  border-radius: 2px;

  &:hover { border-color: $neon-red; color: $neon-red; }
}

.log-list {
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;

  .expanded & { gap: 6px; }
}

.log-item {
  display: flex;
  gap: 4px;
  align-items: baseline;
  font-size: 10px;
  line-height: 1.4;

  .expanded & {
    font-size: 13px;
    line-height: 1.6;
    padding: 4px 0;
    border-bottom: 1px solid rgba($slot-border, 0.15);
  }
}

.log-icon {
  font-family: $font-mono;
  font-size: 8px;
  flex-shrink: 0;

  .expanded & { font-size: 11px; }
}

.log-text {
  color: $text-dim;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  .expanded & {
    color: $text-secondary;
    white-space: normal;
    overflow: visible;
    flex: 1;
  }
}

.log-time {
  font-family: $font-mono;
  font-size: 9px;
  color: $text-dim;
  opacity: 0.5;
  flex-shrink: 0;
}

.log-hint {
  font-size: 8px;
  color: $text-dim;
  opacity: 0.4;
  text-align: center;
  margin-top: 4px;
}

.log-expand-enter-active {
  transition: opacity 0.3s ease;
}

.log-expand-leave-active {
  transition: opacity 0.2s ease;
}

.log-expand-enter-from,
.log-expand-leave-to {
  opacity: 0;
}
</style>
