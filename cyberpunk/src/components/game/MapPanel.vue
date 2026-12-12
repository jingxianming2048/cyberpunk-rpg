<script setup>
import { useWorldStore } from '@/stores/worldStore.js'
import { useChatStore } from '@/stores/chatStore.js'
import { useGameStore } from '@/stores/gameStore.js'
import { computed, ref, watch } from 'vue'

const world = useWorldStore()
const chat = useChatStore()
const game = useGameStore()

const ZONE_PRESETS = {
  '下城区': {
    gridW: 6, gridH: 4,
    landmarks: [
      { name: '生锈的锚酒吧', mapX: 2, mapY: 1, icon: 'bar' },
      { name: '黑礁帮据点', mapX: 4, mapY: 0, icon: 'hideout' },
      { name: '维克多的诊所', mapX: 1, mapY: 3, icon: 'clinic' },
      { name: '地下黑市', mapX: 5, mapY: 2, icon: 'shop' }
    ]
  },
  '旧城区': {
    gridW: 5, gridH: 4,
    landmarks: [
      { name: '女王的仓库', mapX: 3, mapY: 1, icon: 'hideout' },
      { name: '废弃工厂', mapX: 0, mapY: 0, icon: 'wasteland' }
    ]
  },
  '企业区': {
    gridW: 5, gridH: 3,
    landmarks: [
      { name: '天堂数据大厦', mapX: 2, mapY: 0, icon: 'corp' },
      { name: '织田重工总部', mapX: 4, mapY: 0, icon: 'corp' },
      { name: '珊瑚集团能源站', mapX: 0, mapY: 2, icon: 'corp' }
    ]
  }
}

const ICON_COLORS = { bar: '#663344', clinic: '#336644', shop: '#665533', hideout: '#443366', corp: '#334466', street: '#333', wasteland: '#554433' }
const ICON_LABELS = { bar: '🍺', clinic: '🏥', shop: '💰', hideout: '🏚️', corp: '🏢', street: '·', wasteland: '🏭' }

const currentZone = computed(() => world.currentScene?.name || '下城区')
const playerZone = computed(() => currentZone.value)
const playerPos = ref(null)  // { x, y } — 玩家当前在地图上的位置
const zonePreset = computed(() => ZONE_PRESETS[currentZone.value] || { gridW: 5, gridH: 3, landmarks: [] })

// 合并预设地标 + AI 生成的地点
const mapLocations = computed(() => {
  const merged = [...(zonePreset.value.landmarks || [])]
  for (const loc of world.locations) {
    if (loc.zone === currentZone.value || !loc.zone) {
      const exists = merged.find(m => m.name === loc.name)
      if (!exists) {
        merged.push({
          name: loc.name, mapX: loc.mapX, mapY: loc.mapY,
          icon: loc.icon || 'street', status: loc.status
        })
      } else {
        exists.status = loc.status
        if (loc.mapX != null) exists.mapX = loc.mapX
        if (loc.mapY != null) exists.mapY = loc.mapY
        if (loc.icon) exists.icon = loc.icon
      }
    }
  }
  return merged
})

// 自动补全缺失的坐标
const placed = computed(() => {
  const occupied = new Set()
  const result = []
  for (const m of mapLocations.value) {
    if (m.mapX != null) {
      occupied.add(`${m.mapX},${m.mapY}`)
      result.push(m)
    }
  }
  const W = zonePreset.value.gridW
  const H = zonePreset.value.gridH
  for (const m of mapLocations.value) {
    if (m.mapX == null) {
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (!occupied.has(`${x},${y}`)) {
            occupied.add(`${x},${y}`)
            m.mapX = x; m.mapY = y
            result.push(m)
            y = H; break
          }
        }
      }
    }
  }
  return result
})

// 构建网格数据
const gridCells = computed(() => {
  const W = zonePreset.value.gridW
  const H = zonePreset.value.gridH
  const cells = []
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const loc = placed.value.find(l => l.mapX === x && l.mapY === y)
      cells.push({ x, y, location: loc || null })
    }
  }
  return cells
})

const blocked = computed(() => game.combat.active || game.netrun.active)

function goTo(loc) {
  if (blocked.value) return
  if (loc.status === 'locked') return
  // 移动玩家标记到目标地点
  playerPos.value = { x: loc.mapX, y: loc.mapY }
  chat.sendMessage(`前往 ${loc.name}`)
}

// 切区域时重置玩家位置到地图中心
watch(currentZone, () => {
  playerPos.value = null
})
</script>

<template>
  <div class="map-panel">
    <!-- 左栏：像素地图 -->
    <div class="mp-header">{{ currentZone }}</div>
    <Transition name="map-zone" mode="out-in">
      <div class="mp-map-area" :key="currentZone">
        <div
          class="mp-grid"
          :style="{ gridTemplateColumns: `repeat(${zonePreset.gridW}, 1fr)` }"
        >
          <div
            v-for="cell in gridCells"
            :key="`${cell.x},${cell.y}`"
            class="mp-cell"
            :class="{
              landmark: cell.location,
              locked: cell.location?.status === 'locked',
              'player-here': playerPos && playerPos.x === cell.x && playerPos.y === cell.y,
              blocked
            }"
            :style="cell.location ? { background: (ICON_COLORS[cell.location.icon] || '#333') + '66', borderColor: cell.location.status === 'locked' ? '#333' : (ICON_COLORS[cell.location.icon] || '#555') } : {}"
            :title="cell.location ? cell.location.name : ''"
            @click="cell.location && goTo(cell.location)"
          >
            <span v-if="cell.location" class="mp-icon">{{ ICON_LABELS[cell.location.icon] || '·' }}</span>
            <span v-if="cell.location" class="mp-label">{{ cell.location.name.slice(0, 3) }}</span>
            <span v-if="playerPos && playerPos.x === cell.x && playerPos.y === cell.y" class="player-dot">▼</span>
          </div>
        </div>

        <!-- 地点列表 -->
        <div v-if="placed.length > 0" class="mp-locations">
          <div v-for="loc in placed" :key="loc.name" class="mp-loc-item" :class="loc.status"
            @click="!blocked && loc.status !== 'locked' && chat.sendMessage('前往 ' + loc.name)">
            <span class="mp-loc-icon">{{ loc.status === 'completed' ? '✓' : loc.status === 'locked' ? '🔒' : '▸' }}</span>
            <span class="mp-loc-name">{{ loc.name }}</span>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.map-panel {
  padding: 12px;
  height: 100%;
  overflow-y: auto;
}

.mp-header {
  font-family: $font-mono;
  font-size: 12px;
  color: $neon-cyan;
  letter-spacing: 2px;
  margin-bottom: 10px;
  text-align: center;
}

.mp-grid {
  display: grid;
  gap: 2px;
  margin-bottom: 12px;
}

.mp-cell {
  aspect-ratio: 1;
  min-height: 40px;
  background: rgba($bg-input, 0.4);
  border: 1px solid rgba($slot-border, 0.3);
  border-radius: 1px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: default;
  transition: all 0.2s;
  position: relative;

  &.landmark {
    border-width: 1px;
    border-style: solid;
    cursor: pointer;

    &:hover:not(.blocked) {
      transform: scale(1.05);
      z-index: 1;
    }
  }

  &.locked { opacity: 0.3; cursor: default; }
  &.blocked { cursor: default; }

  &.player-here {
    box-shadow: inset 0 0 8px rgba($neon-cyan, 0.3);
  }
}

.mp-icon {
  font-size: 14px;
  line-height: 1;
}

.mp-label {
  font-family: $font-mono;
  font-size: 7px;
  color: $text-dim;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.mp-locations {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.mp-loc-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  font-family: $font-mono;
  font-size: 11px;
  color: $text-secondary;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s;

  &:hover { background: rgba($neon-cyan, 0.05); }

  &.completed { opacity: 0.5; .mp-loc-name { color: $neon-green; } }
  &.locked { opacity: 0.3; cursor: default; }
}

.mp-loc-icon { font-size: 10px; flex-shrink: 0; }
.mp-loc-name { color: $text-primary; transition: color 0.15s; }

// 玩家标记
.player-dot {
  position: absolute;
  bottom: 2px;
  right: 3px;
  font-size: 10px;
  color: $neon-cyan;
  animation: player-blink 1s ease-in-out infinite;
  text-shadow: 0 0 6px rgba($neon-cyan, 0.6);
  pointer-events: none;
  line-height: 1;
}

@keyframes player-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

// Zone 切换动画
.map-zone-enter-active,
.map-zone-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.map-zone-enter-from {
  opacity: 0;
  transform: scale(0.96);
}

.map-zone-leave-to {
  opacity: 0;
  transform: scale(1.03);
}
</style>
