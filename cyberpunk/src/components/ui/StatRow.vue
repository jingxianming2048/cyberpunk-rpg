<script setup>
defineProps({
  label: String,
  value: Number,
  icon: String
})
</script>

<template>
  <div class="stat-row">
    <span class="stat-icon">{{ icon }}</span>
    <span class="stat-label">{{ label }}</span>
    <span class="stat-value">{{ value }}</span>
    <div class="stat-bars">
      <span v-for="i in 5" :key="i" class="bar" :class="{ active: i <= value }"></span>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.stat-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
}

.stat-icon { font-size: 14px; width: 20px; text-align: center; }
.stat-label { font-size: 13px; color: $text-secondary; width: 36px; }
.stat-value { font-family: $font-mono; font-size: 14px; color: $neon-cyan; width: 20px; text-align: center; }

.stat-bars { display: flex; gap: 3px; flex: 1; }

.bar {
  height: 4px;
  flex: 1;
  background: $slot-border;
  border-radius: 1px;
  &.active { background: $neon-cyan; }
}
</style>
