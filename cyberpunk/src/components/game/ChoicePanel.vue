<script setup>
import { useChatStore } from '@/stores/chatStore.js'
import { useCharacterStore } from '@/stores/characterStore.js'
import { useGameStore } from '@/stores/gameStore.js'
import { computed, ref, watch } from 'vue'

const chat = useChatStore()
const character = useCharacterStore()
const game = useGameStore()

// 从最后一条 DM 消息中提取选项
const currentOptions = computed(() => {
  const reversed = [...chat.messages].reverse()
  const lastDm = reversed.find(m => m.role === 'dm')
  if (!lastDm) return []
  const optionAnno = lastDm.annotations.find(a => a.type === 'option')
  return optionAnno?.choices || []
})

// 最近一次 DM 消息 ID，用于判断是否有新选项
const lastDmId = ref(null)

// 选项是否已消耗（玩家做出选择后隐藏）
const consumed = ref(false)

// 监听新 DM 消息：重置 consumed + 记录新 id
watch(() => {
  const reversed = [...chat.messages].reverse()
  const lastDm = reversed.find(m => m.role === 'dm')
  return lastDm?.id
}, (newId) => {
  if (newId && newId !== lastDmId.value) {
    lastDmId.value = newId
    consumed.value = false
  }
})

// 可见性：需要 DM 有选项 + 不在加载 + 打字完成（或玩家可通过输入框绕过）
const visible = computed(() => {
  if (chat.isLoading) return false
  if (consumed.value) return false
  if (game.combat.active) return false
  if (!chat.typingComplete) return false
  return currentOptions.value.length > 0
})

const attrLabels = { reflex: '反射', body: '肉体', tech: '技术', street: '街头' }

function parseGate(choice) {
  const match = choice.match(/^(.*?)\{req:(\w+):(\d+)\}$/)
  if (!match) return { text: choice, locked: false, reason: '' }
  const text = match[1]
  const type = match[2]
  const required = parseInt(match[3])
  const current = type === 'rep'
    ? character.character.streetCred
    : (character.character.attributes[type] ?? 99)
  return {
    text,
    locked: current < required,
    reason: type === 'rep'
      ? `需要声望 ${required}（当前 ${current}）`
      : `需要${attrLabels[type] || type} ${required}（当前 ${current}）`
  }
}

function selectOption(choice) {
  const gate = parseGate(choice)
  if (gate.locked) return
  consumed.value = true
  chat.sendMessage(gate.text)
}

function isLocked(choice) { return parseGate(choice).locked }
function lockReason(choice) { return parseGate(choice).reason }
</script>

<template>
  <Transition name="options-fade">
    <div v-if="visible" class="choice-panel">
      <div class="choice-label">—— 选择行动 ——</div>
      <div class="choice-list">
        <button
          v-for="(choice, i) in currentOptions"
          :key="i"
          class="choice-btn"
          :class="{ locked: isLocked(choice) }"
          :disabled="isLocked(choice) || chat.isLoading"
          @click="selectOption(choice)"
        >
          <span class="choice-icon">▸</span>
          <span class="choice-text">{{ choice }}</span>
          <span v-if="isLocked(choice)" class="choice-lock">🔒 {{ lockReason(choice) }}</span>
        </button>
      </div>
    </div>
  </Transition>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.choice-panel {
  padding: 12px 24px 16px;
  border-top: 1px solid rgba($slot-border, 0.4);
  flex-shrink: 0;
}

.choice-label {
  font-family: $font-mono;
  font-size: 10px;
  color: $text-dim;
  letter-spacing: 2px;
  text-transform: uppercase;
  margin-bottom: 10px;
}

.choice-list {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.choice-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: rgba($bg-input, 0.6);
  border: 1px solid rgba($slot-border, 0.6);
  flex: 1;
  min-width: 120px;
  justify-content: center;
  text-align: center;
  border-radius: 2px;
  font-family: $font-body;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: $text-secondary;

  &:hover:not(:disabled) {
    background: rgba($neon-cyan, 0.08);
    border-color: rgba($neon-cyan, 0.4);
    color: $text-primary;

    .choice-icon {
      color: $neon-cyan;
      transform: translateX(3px);
    }
  }

  &:active:not(:disabled) {
    transform: scale(0.99);
  }

  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
}

.choice-icon {
  font-family: $font-mono;
  font-size: 12px;
  color: $text-dim;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.choice-text {
  flex: 1;
}

.choice-lock {
  font-size: 10px;
  color: $text-dim;
  flex-shrink: 0;
}

// ── 过渡动画 ──
.options-fade-enter-active {
  transition: all 0.4s ease;
}

.options-fade-leave-active {
  transition: all 0.2s ease;
}

.options-fade-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.options-fade-leave-to {
  opacity: 0;
  transform: translateY(-5px);
}
</style>
