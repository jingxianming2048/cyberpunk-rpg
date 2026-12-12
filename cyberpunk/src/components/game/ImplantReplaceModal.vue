<script setup>
import { useCharacterStore } from '@/stores/characterStore.js'
import Modal from '../ui/Modal.vue'

const props = defineProps({
  visible: Boolean,
  newImplant: Object
})

const emit = defineEmits(['close', 'replace'])

const character = useCharacterStore()
const implants = character.character.implants
</script>

<template>
  <Modal :visible="visible" @close="$emit('close')">
    <div class="replace-modal">
      <div class="rm-header">
        <span class="rm-title">义体仓已满</span>
      </div>

      <div v-if="newImplant" class="new-implant-info">
        <span class="label">新义体</span>
        <div class="ni-detail">
          <span class="ni-name">{{ newImplant.name }}</span>
          <span class="ni-meta">占{{ newImplant.slots }}槽 | 人性 −{{ newImplant.humanityCost }}</span>
        </div>
        <p v-if="newImplant.effects" class="ni-effects">{{ newImplant.effects }}</p>
      </div>

      <div class="rm-subtitle">选择要替换的义体</div>

      <div class="implant-list">
        <div v-for="imp in implants" :key="imp.id" class="imp-row">
          <div class="imp-info">
            <span class="imp-name">{{ imp.name }}</span>
            <span class="imp-meta">占{{ imp.slots }}槽 | 人性 −{{ imp.humanityCost }}</span>
          </div>
          <button
            class="btn-replace"
            :disabled="imp.slots < (newImplant?.slots || 0)"
            @click="$emit('replace', imp.id)"
          >
            {{ imp.slots < (newImplant?.slots || 0) ? '槽位不足' : '卸载替换' }}
          </button>
        </div>
      </div>

      <button class="btn-cancel" @click="$emit('close')">取消</button>
    </div>
  </Modal>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.replace-modal {
  min-width: 340px;
}

.rm-header {
  margin-bottom: 12px;
}

.rm-title {
  font-family: $font-mono;
  font-size: 15px;
  color: $neon-red;
}

.new-implant-info {
  background: rgba($neon-cyan, 0.04);
  border: 1px solid rgba($neon-cyan, 0.12);
  padding: 10px 12px;
  border-radius: 2px;
  margin-bottom: 16px;

  .label {
    font-size: 9px;
    font-family: $font-mono;
    color: $neon-cyan;
    text-transform: uppercase;
    letter-spacing: 2px;
  }

  .ni-detail {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-top: 4px;
  }

  .ni-name {
    font-family: $font-mono;
    font-size: 13px;
    color: $text-primary;
  }

  .ni-meta {
    font-size: 10px;
    color: $text-dim;
    font-family: $font-mono;
  }

  .ni-effects {
    font-size: 11px;
    color: $text-secondary;
    margin: 4px 0 0;
  }
}

.rm-subtitle {
  font-size: 11px;
  color: $text-dim;
  margin-bottom: 8px;
}

.implant-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
}

.imp-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  background: $bg-input;
  border: 1px solid $slot-border;
  border-radius: 2px;
}

.imp-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.imp-name {
  font-family: $font-mono;
  font-size: 12px;
  color: $text-primary;
}

.imp-meta {
  font-size: 10px;
  color: $text-dim;
  font-family: $font-mono;
}

.btn-replace {
  padding: 4px 12px;
  font-family: $font-mono;
  font-size: 10px;
  letter-spacing: 1px;
  cursor: pointer;
  background: transparent;
  border: 1px solid $neon-red;
  color: $neon-red;
  border-radius: 2px;
  transition: all 0.15s;
  white-space: nowrap;

  &:hover:not(:disabled) {
    background: rgba($neon-red, 0.1);
  }

  &:disabled {
    opacity: 0.25;
    cursor: default;
  }
}

.btn-cancel {
  width: 100%;
  padding: 6px;
  font-family: $font-mono;
  font-size: 11px;
  cursor: pointer;
  background: transparent;
  border: 1px solid $slot-border;
  color: $text-dim;
  letter-spacing: 1px;
  transition: all 0.15s;

  &:hover {
    border-color: $text-secondary;
    color: $text-secondary;
  }
}
</style>
