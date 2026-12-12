<script setup>
defineProps({
  visible: Boolean
})

defineEmits(['close'])
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="modal-overlay" @click.self="$emit('close')">
      <div class="modal-box">
        <slot />
      </div>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.modal-box {
  background: $bg-panel;
  border: 1px solid $slot-border;
  border-radius: 4px;
  padding: 24px;
  min-width: 300px;
  max-width: 90vw;
}
</style>
