<script setup>
import { useChatStore } from '@/stores/chatStore.js'
import { ref, watch, computed } from 'vue'

const chat = useChatStore()

// 最后一条 DM 消息
const lastDmMessage = computed(() => {
  const reversed = [...chat.messages].reverse()
  return reversed.find(m => m.role === 'dm') || null
})

// typewriter 状态
const revealedLength = ref(0)
const isTyping = ref(false)
let typeTimer = null

// 当前显示文本
const displayText = computed(() => {
  if (!lastDmMessage.value) return ''
  const full = lastDmMessage.value.content
  if (revealedLength.value >= full.length) return full
  return full.slice(0, revealedLength.value)
})

// 监听新消息
watch(() => lastDmMessage.value?.id, (newId, oldId) => {
  if (newId && newId !== oldId) {
    chat.typingComplete = false
    startTypewriter()
  }
})

function startTypewriter() {
  clearInterval(typeTimer)
  revealedLength.value = 0
  isTyping.value = true
  const full = lastDmMessage.value?.content || ''
  const SPEED = 30

  typeTimer = setInterval(() => {
    if (revealedLength.value < full.length) {
      revealedLength.value++
    } else {
      clearInterval(typeTimer)
      isTyping.value = false
      chat.typingComplete = true
    }
  }, SPEED)
}

function skip() {
  if (!lastDmMessage.value) return
  if (isTyping.value) {
    clearInterval(typeTimer)
    revealedLength.value = lastDmMessage.value.content.length
    isTyping.value = false
    chat.typingComplete = true
  }
}

</script>

<template>
  <div class="message-box" @click="skip">
    <div v-if="!lastDmMessage && chat.messages.length === 0" class="empty-box">
      <p class="empty-title">系统在线</p>
      <span class="empty-hint">等待 DM 叙事开始...</span>
    </div>

    <div v-if="lastDmMessage" class="narrative">
      <p class="narrative-text">
        {{ displayText }}
        <span v-if="isTyping" class="cursor">|</span>
      </p>
      <div v-if="isTyping" class="skip-hint">点击跳过</div>
    </div>

    <div v-if="chat.isLoading" class="loading-box">
      <span class="cursor blink">|</span> AI 正在书写...
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.message-box {
  flex: 1;
  overflow-y: auto;
  padding: 24px 28px;
  cursor: default;
  min-height: 0;
}

.empty-box {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: $text-dim;

  .empty-title {
    font-family: $font-mono;
    color: $neon-cyan;
    font-size: 18px;
    letter-spacing: 2px;
    margin-bottom: 6px;
  }

  .empty-hint { font-size: 12px; }
}

.narrative { position: relative; }

.narrative-text {
  font-family: $font-body;
  font-size: 15px;
  line-height: 2;
  color: $text-primary;
  white-space: pre-wrap;
  letter-spacing: 0.5px;
}

.cursor {
  color: $neon-cyan;
  font-weight: bold;

  &.blink { animation: blink 1s infinite; }
}

.skip-hint {
  position: absolute;
  right: 0;
  bottom: -20px;
  font-size: 10px;
  color: $text-dim;
  font-family: $font-mono;
  opacity: 0.5;
}
.loading-box {
  color: $text-dim;
  font-family: $font-mono;
  font-size: 13px;
  padding: 16px 0;
  letter-spacing: 1px;
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}
</style>
