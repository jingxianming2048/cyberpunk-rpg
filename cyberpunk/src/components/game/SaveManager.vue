<script setup>
import { ref, computed, watch } from 'vue'
import { useGameStore } from '@/stores/gameStore.js'
import { useCharacterStore } from '@/stores/characterStore.js'
import { useImplantStore } from '@/stores/implantStore.js'
import { useChatStore } from '@/stores/chatStore.js'
import { useWorldStore } from '@/stores/worldStore.js'
import { getSaves, saveGame, loadSaveData, deleteSave, formatSaveTime } from '@/services/saveService.js'
import Modal from '../ui/Modal.vue'

const emit = defineEmits(['close'])
const props = defineProps({ visible: Boolean })

const game = useGameStore()
const character = useCharacterStore()
const implant = useImplantStore()
const chat = useChatStore()
const world = useWorldStore()

const saves = ref(new Array(5).fill(null))
const confirmLoad = ref(null)
const confirmDelete = ref(null)
const savedMessage = ref('')

// 打开弹窗时加载存档列表
watch(() => props.visible, async (v) => {
  if (v) {
    try { saves.value = await getSaves() } catch (_) { saves.value = new Array(5).fill(null) }
  }
})

async function handleSave(index) {
  try {
    await saveGame(
      index,
      game.$state,
      character.$state,
      implant.$state,
      chat.$state,
      world.$state
    )
    saves.value = await getSaves()
    savedMessage.value = `已保存到 存档 ${index + 1}`
    setTimeout(() => { savedMessage.value = '' }, 2000)
  } catch (err) {
    savedMessage.value = '保存失败：' + err.message
  }
}

function handleLoad(index) {
  confirmLoad.value = index
}

async function confirmLoadExecute(index) {
  try {
    const data = await loadSaveData(index)
    game.$patch(data.game)
    character.$patch(data.character)
    implant.$patch(data.implant)
    chat.$patch(data.chat)
    world.$patch(data.world)
    confirmLoad.value = null
    savedMessage.value = '存档读取成功'
    setTimeout(() => {
      savedMessage.value = ''
      emit('close')
    }, 800)
  } catch (err) {
    console.error('读档失败:', err)
    savedMessage.value = '读档失败'
    confirmLoad.value = null
  }
}

function handleDelete(index) {
  confirmDelete.value = index
}

async function confirmDeleteExecute(index) {
  await deleteSave(index)
  saves.value = await getSaves()
  confirmDelete.value = null
}

function cancelConfirm() {
  confirmLoad.value = null
  confirmDelete.value = null
}

const humanityColor = (h, max) => {
  const pct = h / max
  if (pct >= 0.8) return '#00ff66'
  if (pct >= 0.5) return '#ffe600'
  return '#ff3333'
}
</script>

<template>
  <Modal :visible="visible" @close="$emit('close')">
    <div class="save-manager">
      <div class="sm-header">
        <span class="sm-title">存档管理</span>
        <span v-if="savedMessage" class="sm-toast">{{ savedMessage }}</span>
      </div>

      <!-- 确认读档 -->
      <div v-if="confirmLoad !== null" class="confirm-box">
        <p>确定要读取 <strong>存档 {{ confirmLoad + 1 }}</strong> 吗？当前进度将被覆盖。</p>
        <div class="confirm-actions">
          <button class="btn-confirm" @click="confirmLoadExecute(confirmLoad)">确认读取</button>
          <button class="btn-cancel" @click="cancelConfirm">取消</button>
        </div>
      </div>

      <!-- 确认删除 -->
      <div v-else-if="confirmDelete !== null" class="confirm-box">
        <p>确定要删除 <strong>存档 {{ confirmDelete + 1 }}</strong> 吗？此操作不可撤销。</p>
        <div class="confirm-actions">
          <button class="btn-confirm danger" @click="confirmDeleteExecute(confirmDelete)">确认删除</button>
          <button class="btn-cancel" @click="cancelConfirm">取消</button>
        </div>
      </div>

      <!-- 存档列表 -->
      <div v-else class="slot-list">
        <div
          v-for="(save, i) in saves"
          :key="i"
          class="save-slot"
          :class="{ filled: save, empty: !save }"
        >
          <template v-if="save">
            <div class="slot-info">
              <div class="slot-name">
                {{ save.name }}
                <span class="slot-time">{{ formatSaveTime(save.timestamp) }}</span>
              </div>
              <div class="slot-summary">
                <span>{{ save.summary.characterName }}</span>
                <span class="sep">|</span>
                <span>{{ save.summary.location }}</span>
                <span class="sep">|</span>
                <span>轮次 {{ save.summary.turn }}</span>
                <span class="sep">|</span>
                <span :style="{ color: humanityColor(save.summary.humanity, save.summary.humanityMax) }">
                  人性 {{ save.summary.humanity }}/{{ save.summary.humanityMax }}
                </span>
              </div>
            </div>
            <div class="slot-actions">
              <button class="btn-load" @click="handleLoad(i)">读取</button>
              <button class="btn-delete" @click="handleDelete(i)">✕</button>
            </div>
          </template>
          <template v-else>
            <div class="slot-info">
              <span class="slot-name empty-label">存档 {{ i + 1 }} — 空</span>
            </div>
            <div class="slot-actions">
              <button class="btn-save" @click="handleSave(i)">保存</button>
            </div>
          </template>
        </div>
      </div>
    </div>
  </Modal>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.save-manager {
  min-width: 420px;
}

.sm-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.sm-title {
  font-family: $font-mono;
  font-size: 16px;
  color: $neon-cyan;
}

.sm-toast {
  font-size: 12px;
  color: $neon-green;
  font-family: $font-mono;
}

.confirm-box {
  padding: 12px 0;

  p {
    color: $text-secondary;
    font-size: 13px;
    margin-bottom: 12px;

    strong { color: $neon-yellow; }
  }
}

.confirm-actions {
  display: flex;
  gap: 8px;
}

.btn-confirm, .btn-cancel {
  padding: 6px 18px;
  font-family: $font-mono;
  font-size: 12px;
  cursor: pointer;
  border: 1px solid $slot-border;
  background: transparent;
  color: $text-secondary;
  letter-spacing: 1px;

  &:hover { border-color: $neon-cyan; color: $neon-cyan; }
}

.btn-confirm.danger {
  &:hover { border-color: $neon-red; color: $neon-red; }
}

.slot-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.save-slot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border: 1px solid $slot-border;
  border-radius: 2px;
  background: $bg-input;
  transition: border-color 0.15s;

  &.filled:hover { border-color: rgba($neon-cyan, 0.3); }
  &.empty { opacity: 0.5; }
}

.slot-info {
  flex: 1;
  min-width: 0;
}

.slot-name {
  font-family: $font-mono;
  font-size: 13px;
  color: $text-primary;
  margin-bottom: 3px;

  .slot-time {
    font-size: 10px;
    color: $text-dim;
    margin-left: 10px;
  }

  &.empty-label {
    color: $text-dim;
  }
}

.slot-summary {
  font-size: 11px;
  color: $text-dim;
  display: flex;
  gap: 4px;
  flex-wrap: wrap;

  .sep { color: $slot-border; }
}

.slot-actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
  margin-left: 12px;
}

.btn-save, .btn-load, .btn-delete {
  padding: 5px 12px;
  font-family: $font-mono;
  font-size: 11px;
  letter-spacing: 1px;
  cursor: pointer;
  background: transparent;
  border: 1px solid $slot-border;
  color: $text-secondary;
  transition: all 0.15s;

  &:hover {
    border-color: $neon-cyan;
    color: $neon-cyan;
  }
}

.btn-delete {
  padding: 5px 8px;
  font-size: 10px;

  &:hover {
    border-color: $neon-red;
    color: $neon-red;
  }
}
</style>
