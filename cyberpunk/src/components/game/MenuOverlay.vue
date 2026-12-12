<script setup>
import { useCharacterStore } from '@/stores/characterStore.js'
import { useImplantStore } from '@/stores/implantStore.js'
import { useWorldStore } from '@/stores/worldStore.js'
import { useGameStore } from '@/stores/gameStore.js'
import { ref, computed, watch } from 'vue'

const props = defineProps({ initialPanel: { type: String, default: null } })
const emit = defineEmits(['close'])

const character = useCharacterStore()
const implant = useImplantStore()
const world = useWorldStore()
const game = useGameStore()

// 当前打开的面板
const activePanel = ref(props.initialPanel) // 'character' | 'implants' | 'items' | 'npcs' | 'worldlog' | 'save'

// 外部可通过 initialPanel 指定默认面板
watch(() => props.initialPanel, (val) => { if (val) activePanel.value = val })

const panels = [
  { key: 'character', label: '角色', icon: '📋' },
  { key: 'implants', label: '义体', icon: '⚙️' },
  { key: 'items', label: '物品', icon: '🎒' },
  { key: 'npcs', label: '人物', icon: '👤' },
  { key: 'worldlog', label: '词条', icon: '📖' },
  { key: 'save', label: '存档', icon: '💾' },
]

const attr = character.character.attributes
const attrLabels = { reflex: '反射', body: '肉体', tech: '技术', street: '街头' }

const typeLabels = { consumable: '消耗品', weapon: '武器', tool: '工具', misc: '杂物', key: '关键' }
const typeColors = { consumable: '#00ff66', weapon: '#ff3333', tool: '#00f0ff', misc: '#8888aa', key: '#ffe600' }

function returnToHome() {
  const piniaKeys = ['game', 'character', 'implant', 'chat', 'world']
  piniaKeys.forEach(k => localStorage.removeItem(k))
  location.replace('/')
}

function useItem(item) {
  if (item.type === 'consumable') {
    character.removeItem(item.id, 1)
  }
}

function equipItem(item) {
  if (item.type === 'weapon') {
    character.equipWeapon(item.id)
  }
}
</script>

<template>
  <Teleport to="body">
    <div class="menu-overlay" @click.self="emit('close')">
      <div class="menu-container">
        <!-- 侧栏 -->
        <nav class="menu-nav">
          <div class="menu-title">菜单</div>
          <button
            v-for="p in panels"
            :key="p.key"
            :class="['nav-item', { active: activePanel === p.key }]"
            @click="activePanel = activePanel === p.key ? null : p.key"
          >
            <span class="nav-icon">{{ p.icon }}</span>
            <span class="nav-label">{{ p.label }}</span>
          </button>
          <div class="nav-spacer"></div>
          <button class="nav-item nav-close" @click="emit('close')">✕ 关闭菜单</button>
        </nav>

        <!-- 内容区 -->
        <div class="menu-content">
          <!-- 角色 -->
          <div v-if="activePanel === 'character'" class="panel">
            <h4>{{ character.character.name || '未命名' }}</h4>
            <p class="sub">{{ character.character.background }}</p>
            <div class="attr-list">
              <div v-for="(val, key) in attr" :key="key" class="attr-item">
                <span class="attr-name">{{ attrLabels[key] }}</span>
                <span class="attr-bar-sm">
                  <span class="bar-fill" :style="{ width: (val / 5) * 100 + '%' }"></span>
                </span>
                <span class="attr-val">{{ val }}</span>
              </div>
            </div>
            <div class="info-grid">
              <div class="info-cell"><span>HP</span><span>{{ character.character.hp }}/{{ character.character.maxHp }}</span></div>
              <div class="info-cell"><span>护甲</span><span>{{ character.character.armor }}</span></div>
              <div class="info-cell"><span>信用点</span><span>€${{ character.character.credits }}</span></div>
              <div class="info-cell"><span>声望</span><span>{{ character.character.streetCred }}</span></div>
            </div>
          </div>

          <!-- 义体 -->
          <div v-if="activePanel === 'implants'" class="panel">
            <h4>义体 <span class="sub">({{ implant.usedSlots }}/{{ implant.maxSlots }} 槽)</span></h4>
            <div v-if="implant.implants.length === 0" class="empty">暂无义体</div>
            <div v-for="imp in implant.implants" :key="imp.id" class="implant-card">
              <div class="imp-head">
                <span class="imp-name">{{ imp.name }}</span>
                <span class="imp-slots">{{ imp.slots }}槽 · 人性{{ imp.humanityCost }}</span>
              </div>
              <div class="imp-effects">{{ imp.effects }}</div>
              <div v-if="imp.origin" class="imp-origin">来源：{{ imp.origin }}</div>
              <div v-if="imp.usable" class="imp-usable">可激活 · 剩余{{ imp.useCharges }}次</div>
            </div>
          </div>

          <!-- 物品 -->
          <div v-if="activePanel === 'items'" class="panel">
            <h4>物品 <span class="sub">({{ (character.character.items || []).length }}件)</span></h4>
            <div v-if="(character.character.items || []).length === 0" class="empty">背包空空</div>
            <div v-for="item in character.character.items" :key="item.id" class="item-card">
              <div class="item-head">
                <span class="item-name">{{ item.name }}</span>
                <span class="item-type" :style="{ color: typeColors[item.type] || '#888' }">
                  {{ typeLabels[item.type] || item.type }}
                </span>
              </div>
              <div class="item-desc">{{ item.description }}</div>
              <div v-if="item.quantity > 1" class="item-qty">×{{ item.quantity }}</div>
              <div class="item-actions">
                <button v-if="item.type === 'consumable'" class="mini-btn" @click="useItem(item)">使用</button>
                <button v-if="item.type === 'weapon'" class="mini-btn" @click="equipItem(item)">
                  {{ character.equippedWeapon?.id === item.id ? '已装备' : '装备' }}
                </button>
              </div>
            </div>
          </div>

          <!-- NPC -->
          <div v-if="activePanel === 'npcs'" class="panel">
            <h4>已知人物</h4>
            <div v-if="world.knownNpcs.length === 0" class="empty">尚未结识任何人</div>
            <div v-for="npc in world.knownNpcs" :key="npc.name" class="npc-card">
              <div class="npc-head">
                <span class="npc-name">{{ npc.name }}</span>
                <span class="npc-role">{{ npc.role }}</span>
              </div>
              <div v-if="npc.location" class="npc-meta">{{ npc.location }}</div>
              <div v-if="npc.impression" class="npc-meta">{{ npc.impression }}</div>
              <div class="npc-relation" :class="{ positive: (npc.relationScore || 0) > 0, negative: (npc.relationScore || 0) < 0 }">
                关系 {{ (npc.relationScore || 0) > 0 ? '+' : '' }}{{ npc.relationScore || 0 }}
              </div>
            </div>
          </div>

          <!-- 世界词条 -->
          <div v-if="activePanel === 'worldlog'" class="panel">
            <h4>世界词条</h4>
            <div v-if="world.logEntries.length === 0" class="empty">暂无词条</div>
            <div v-for="entry in world.logEntries" :key="entry.term" class="log-card">
              <div class="log-term">{{ entry.term }}</div>
              <div class="log-desc">{{ entry.description }}</div>
            </div>
          </div>

          <!-- 存档 -->
          <div v-if="activePanel === 'save'" class="panel">
            <h4>存档管理</h4>
            <p class="hint">刷新页面自动存档。如需手动导出/导入，请使用存档管理器。</p>
            <button class="danger-btn" @click="returnToHome">返回首页（当前进度将丢失）</button>
          </div>

          <!-- 空状态 -->
          <div v-if="!activePanel" class="panel empty-state">
            <p>选择一个分类查看详情</p>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.menu-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.75);
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: fadeIn 0.15s ease;
}

.menu-container {
  width: 720px;
  max-width: 95vw;
  height: 480px;
  max-height: 85vh;
  background: $bg-panel;
  border: 1px solid $slot-border;
  display: flex;
  border-radius: 4px;
  overflow: hidden;
}

// ── 导航 ──
.menu-nav {
  width: 140px;
  flex-shrink: 0;
  background: rgba($bg-dark, 0.5);
  border-right: 1px solid $slot-border;
  display: flex;
  flex-direction: column;
  padding: 12px 8px;
}

.menu-title {
  font-family: $font-mono;
  font-size: 13px;
  color: $neon-cyan;
  letter-spacing: 2px;
  text-align: center;
  margin-bottom: 12px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: transparent;
  border: none;
  color: $text-secondary;
  font-family: $font-mono;
  font-size: 12px;
  letter-spacing: 1px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s;

  &:hover { background: rgba($neon-cyan, 0.08); color: $text-primary; }
  &.active { background: rgba($neon-cyan, 0.12); color: $neon-cyan; }
}

.nav-icon { font-size: 14px; }

.nav-spacer { flex: 1; }

.nav-close {
  color: $text-dim;
  &:hover { color: $neon-red; }
}

// ── 内容区 ──
.menu-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
}

.panel {
  h4 {
    font-family: $font-mono;
    color: $neon-cyan;
    font-size: 15px;
    margin-bottom: 12px;
    letter-spacing: 1px;

    .sub { font-size: 11px; color: $text-dim; font-weight: normal; }
  }

  .sub { font-size: 11px; color: $text-dim; }
}

.empty { font-size: 12px; color: $text-dim; font-style: italic; }
.hint { font-size: 12px; color: $text-dim; line-height: 1.6; margin-bottom: 12px; }

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;

  p { color: $text-dim; font-size: 13px; }
}

// 属性
.attr-list { margin-bottom: 12px; }
.attr-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
}

.attr-name {
  font-family: $font-mono;
  font-size: 12px;
  color: $text-secondary;
  width: 36px;
  flex-shrink: 0;
}

.attr-bar-sm {
  flex: 1;
  height: 4px;
  background: $slot-border;
  border-radius: 2px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  background: $neon-cyan;
  border-radius: 2px;
  transition: width 0.3s;
}

.attr-val {
  font-family: $font-mono;
  font-size: 14px;
  color: $neon-cyan;
  width: 20px;
  text-align: right;
}

// 信息网格
.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.info-cell {
  background: rgba($bg-input, 0.5);
  padding: 6px 10px;
  border-radius: 2px;
  display: flex;
  justify-content: space-between;

  span:first-child { font-size: 11px; color: $text-dim; }
  span:last-child { font-family: $font-mono; font-size: 12px; color: $neon-yellow; }
}

// 义体
.implant-card {
  background: rgba($bg-input, 0.4);
  padding: 8px 10px;
  margin-bottom: 6px;
  border-radius: 2px;
  border-left: 2px solid $neon-magenta;
}

.imp-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 2px;
}

.imp-name { font-family: $font-mono; font-size: 12px; color: $text-primary; }
.imp-slots { font-size: 10px; color: $text-dim; font-family: $font-mono; }
.imp-effects { font-size: 11px; color: $text-secondary; line-height: 1.5; }
.imp-origin { font-size: 10px; color: $text-dim; font-style: italic; margin-top: 2px; }
.imp-usable { font-size: 10px; color: $neon-green; font-family: $font-mono; margin-top: 2px; }

// 物品
.item-card {
  padding: 8px 0;
  border-bottom: 1px solid rgba($slot-border, 0.4);
  &:last-child { border-bottom: none; }
}

.item-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 2px;
}

.item-name { font-family: $font-mono; font-size: 12px; color: $text-primary; }
.item-type { font-size: 9px; letter-spacing: 1px; font-family: $font-mono; }
.item-desc { font-size: 11px; color: $text-dim; line-height: 1.4; }
.item-qty { font-size: 10px; color: $neon-cyan; font-family: $font-mono; margin-top: 2px; }

.item-actions { margin-top: 4px; }
.mini-btn {
  padding: 2px 10px;
  font-family: $font-mono;
  font-size: 10px;
  background: transparent;
  border: 1px solid $slot-border;
  color: $text-dim;
  cursor: pointer;
  border-radius: 2px;

  &:hover { border-color: $neon-cyan; color: $neon-cyan; }
}

// NPC
.npc-card {
  padding: 8px 0;
  border-bottom: 1px solid rgba($slot-border, 0.4);

  &:last-child { border-bottom: none; }
}

.npc-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.npc-name { font-family: $font-mono; font-size: 12px; color: $neon-magenta; }
.npc-role { font-size: 10px; color: $text-dim; font-family: $font-mono; }
.npc-meta { font-size: 10px; color: $text-dim; font-style: italic; margin-top: 2px; }

.npc-relation {
  font-family: $font-mono; font-size: 10px;
  color: $text-dim; margin-top: 4px;
  &.positive { color: $neon-green; }
  &.negative { color: $neon-red; }
}

// 词条
.log-card {
  padding: 8px 0;
  border-bottom: 1px solid rgba($slot-border, 0.4);
  &:last-child { border-bottom: none; }
}

.log-term {
  font-family: $font-mono;
  font-size: 12px;
  color: $neon-yellow;
  margin-bottom: 2px;
}

.log-desc { font-size: 11px; color: $text-dim; }

// 危险按钮
.danger-btn {
  padding: 8px 16px;
  background: transparent;
  border: 1px solid $neon-red;
  color: $neon-red;
  font-family: $font-mono;
  font-size: 12px;
  letter-spacing: 1px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s;

  &:hover {
    background: rgba($neon-red, 0.1);
    box-shadow: 0 0 8px rgba($neon-red, 0.2);
  }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>
