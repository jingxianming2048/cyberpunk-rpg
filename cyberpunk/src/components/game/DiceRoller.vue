<script setup>
import { useChatStore } from '@/stores/chatStore.js'
import { useCharacterStore } from '@/stores/characterStore.js'
import { check } from '@/services/diceService.js'
import { ref, watch } from 'vue'
import Modal from '../ui/Modal.vue'

const chat = useChatStore()
const character = useCharacterStore()

const visible = ref(false)
const currentCheck = ref(null)
const rollResult = ref(null)
const rolling = ref(false)

const attrLabels = {
  reflex: '反射',
  body: '肉体',
  tech: '技术',
  street: '街头'
}

// 只监听检定标记（其他标记副作用已在 chatStore.dmResponds 中处理）
// 用 Set 记录已处理的标注，防止重复触发
const processedChecks = new Set()

watch(
  () => chat.messages.length,
  () => {
    const lastDM = [...chat.messages].reverse().find(m => m.role === 'dm')
    if (!lastDM) return
    const checkAnno = lastDM.annotations.find(a => a.type === 'check')
    if (!checkAnno) return
    // 已处理过的标注跳过
    const key = `${lastDM.id}-${checkAnno.attribute}-${checkAnno.dc}`
    if (processedChecks.has(key)) return
    processedChecks.add(key)
    triggerCheck(checkAnno)
  }
)

async function triggerCheck(annotation) {
  currentCheck.value = annotation
  visible.value = true
  rollResult.value = null
  rolling.value = true

  await new Promise(r => setTimeout(r, 1200))

  const attrVal = character.getCheckBonus(annotation.attribute)
  const result = check(attrVal, annotation.dc)
  rollResult.value = result
  rolling.value = false
}

function close() {
  if (rollResult.value && currentCheck.value) {
    const attrName = attrLabels[currentCheck.value.attribute] || currentCheck.value.attribute
    const bonus = character.getCheckBonus(currentCheck.value.attribute)
    const success = rollResult.value.success
    chat.addMessage('system',
      `【检定结果】${attrName}：d20=${rollResult.value.rolled} + ${bonus} = ${rollResult.value.total}，DC${currentCheck.value.dc}，${success ? '成功' : '失败'}`
    )
  }
  // 倒地倒计时：每次检定后推进
  if (character.isDowned) {
    character.tickDeathCountdown()
    if (character.deathCountdown > 0) {
      chat.addMessage('system', `倒地中… 还剩 ${character.deathCountdown} 轮`)
    } else if (character.character.status === 'dying') {
      chat.addMessage('system', '你已濒死。需要紧急救治…')
    }
  }
  visible.value = false
  currentCheck.value = null
  rollResult.value = null
}
</script>

<template>
  <Modal :visible="visible" @close="close">
    <div class="dice-roller">
      <div class="dice-title">检定</div>

      <template v-if="currentCheck">
        <div class="check-info">
          <span>{{ attrLabels[currentCheck.attribute] }}</span>
          <span class="dc">DC {{ currentCheck.dc }}</span>
        </div>

        <div v-if="rolling" class="rolling-animation">
          <div class="dice-face">...</div>
          <span>骰子在转...</span>
        </div>

        <div v-else-if="rollResult" class="result">
          <div class="dice-face">{{ rollResult.rolled }}</div>
          <div class="total">
            {{ rollResult.rolled }} + {{ character.getCheckBonus(currentCheck.attribute) }}
            = <span :class="rollResult.success ? 'success' : 'fail'">{{ rollResult.total }}</span>
          </div>
          <div class="verdict" :class="rollResult.success ? 'success' : 'fail'">
            {{ rollResult.success ? '成功' : '失败' }}
          </div>
        </div>
      </template>

      <button class="btn-close" @click="close">确认</button>
    </div>
  </Modal>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.dice-roller {
  text-align: center;
  min-width: 240px;
}

.dice-title {
  font-family: $font-mono;
  font-size: 14px;
  color: $text-secondary;
  margin-bottom: 16px;
}

.check-info {
  display: flex;
  justify-content: center;
  gap: 12px;
  font-family: $font-mono;
  font-size: 16px;
  margin-bottom: 20px;

  .dc { color: $neon-yellow; }
}

.rolling-animation {
  padding: 24px 0;

  .dice-face { font-size: 48px; color: $neon-cyan; animation: pulse 0.5s infinite; }
  span { font-size: 12px; color: $text-dim; font-family: $font-mono; }
}

.result {
  padding: 16px 0;

  .dice-face { font-family: $font-mono; font-size: 56px; color: $neon-cyan; margin-bottom: 8px; }
  .total { font-family: $font-mono; font-size: 14px; color: $text-secondary; margin-bottom: 8px; }
}

.verdict {
  font-family: $font-mono;
  font-size: 18px;
  letter-spacing: 2px;

  &.success { color: $neon-green; }
  &.fail { color: $neon-red; }
}

.success { color: $neon-green; }
.fail { color: $neon-red; }

.btn-close {
  margin-top: 12px;
  padding: 8px 24px;
  background: transparent;
  border: 1px solid $slot-border;
  color: $text-secondary;
  font-family: $font-mono;
  font-size: 12px;
  cursor: pointer;

  &:hover { border-color: $neon-cyan; color: $neon-cyan; }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
</style>
