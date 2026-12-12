<script setup>
import { ref } from 'vue'
import { useChatStore } from '@/stores/chatStore.js'

const chat = useChatStore()
const input = ref('')

function submit() {
  const text = input.value.trim()
  if (!text || chat.isLoading) return
  chat.sendMessage(text)
  input.value = ''
}
</script>

<template>
  <div class="input-panel">
    <input
      v-model="input"
      type="text"
      placeholder="输入你的行动..."
      :disabled="chat.isLoading"
      @keydown.enter="submit"
      class="input-field"
    />
    <button
      class="btn-send"
      :disabled="chat.isLoading || !input.trim()"
      @click="submit"
    >
      发送
    </button>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.input-panel {
  display: flex;
  padding: 12px 16px;
  background: $bg-panel;
  border-top: 1px solid $slot-border;
  gap: 8px;
}

.input-field {
  flex: 1;
  background: $bg-input;
  border: 1px solid $slot-border;
  color: $text-primary;
  padding: 10px 14px;
  font-family: $font-body;
  font-size: 14px;
  border-radius: 2px;
  outline: none;

  &:focus { border-color: $neon-cyan; }
  &::placeholder { color: $text-dim; }
  &:disabled { opacity: 0.4; }
}

.btn-send {
  padding: 10px 20px;
  background: transparent;
  border: 1px solid $neon-cyan;
  color: $neon-cyan;
  font-family: $font-mono;
  font-size: 13px;
  letter-spacing: 1px;
  cursor: pointer;

  &:hover:not(:disabled) { background: rgba($neon-cyan, 0.1); }
  &:disabled { opacity: 0.3; cursor: default; }
}
</style>
