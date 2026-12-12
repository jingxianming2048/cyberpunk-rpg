<script setup>
import { useRouter } from 'vue-router'
import { useGameStore } from '@/stores/gameStore.js'
import { useCharacterStore } from '@/stores/characterStore.js'
import { useImplantStore } from '@/stores/implantStore.js'
import { useChatStore } from '@/stores/chatStore.js'
import { useWorldStore } from '@/stores/worldStore.js'
import { useAuthStore } from '@/stores/authStore.js'
import { getSaves } from '@/services/saveService.js'
import { computed, ref, onMounted } from 'vue'

const router = useRouter()
const game = useGameStore()
const character = useCharacterStore()
const implant = useImplantStore()
const chat = useChatStore()
const world = useWorldStore()
const auth = useAuthStore()

const savedGames = ref([])        // 从后端加载的存档列表
const loadingSaves = ref(true)
const resumeSlot = ref(null)      // 玩家选择要恢复的槽位

const hasSave = computed(() => savedGames.value.some(s => s !== null))

// 取最新存档的摘要信息
const latestSave = computed(() => {
  const saves = savedGames.value.filter(Boolean)
  if (!saves.length) return null
  return saves.reduce((a, b) => (a.timestamp > b.timestamp ? a : b))
})

const charName = computed(() => {
  if (latestSave.value?.summary?.characterName) return latestSave.value.summary.characterName
  return character.character?.name || '无名佣兵'
})

onMounted(async () => {
  loadingSaves.value = true
  try {
    savedGames.value = await getSaves()
  } catch (_) {
    savedGames.value = new Array(5).fill(null)
  } finally {
    loadingSaves.value = false
  }
})

async function handleContinue() {
  if (!latestSave.value) return
  const slot = latestSave.value.slot
  try {
    const { loadSaveData } = await import('@/services/saveService.js')
    const data = await loadSaveData(slot)
    game.$patch(data.game)
    character.$patch(data.character)
    implant.$patch(data.implant)
    chat.$patch(data.chat)
    world.$patch(data.world)
    router.push('/game')
  } catch (err) {
    console.error('读档失败:', err)
  }
}

async function handleLogout() {
  await auth.logout()
  router.push('/login')
}
</script>

<template>
  <div class="home-page">
    <!-- 装饰背景 -->
    <div class="bg-grid"></div>
    <div class="bg-scanline"></div>

    <div class="home-content">
      <div class="logo">
        <div class="logo-line"></div>
        <h1 class="logo-title">赛博朋克</h1>
        <p class="logo-sub">AI 文字跑团</p>
      </div>

      <div class="tagline">
        霓虹之下，钢铁之中。<br />
        你的故事，从这里开始。
      </div>

      <div class="menu">
        <button class="menu-btn primary" @click="router.push('/setup')">
          <span class="btn-icon">+</span>
          新游戏
        </button>

        <button
          v-if="hasSave"
          class="menu-btn"
          @click="handleContinue"
        >
          <span class="btn-icon">▶</span>
          继续游戏
          <span v-if="latestSave" class="btn-hint">
            {{ latestSave.summary?.characterName || '?' }} · 轮{{ latestSave.summary?.turn || '?' }}
          </span>
        </button>

        <button v-else class="menu-btn disabled" disabled>
          <span class="btn-icon">▶</span>
          {{ loadingSaves ? '加载中…' : '继续游戏' }}
          <span class="btn-hint">{{ loadingSaves ? '' : '无存档' }}</span>
        </button>
      </div>

      <div class="footer">
        <span>DeepSeek AI · Vue 3 · 赛博朋克世界观</span>
      </div>

      <div class="user-bar">
        <span class="user-name">👤 {{ auth.username }}</span>
        <button class="user-logout" @click="handleLogout">退出</button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.home-page {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $bg-dark;
  position: relative;
  overflow: hidden;
}

// ── 装饰：网格背景 ──
.bg-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba($neon-cyan, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba($neon-cyan, 0.03) 1px, transparent 1px);
  background-size: 60px 60px;
  mask-image: radial-gradient(ellipse at center, black 30%, transparent 70%);
}

// ── 装饰：扫描线 ──
.bg-scanline {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 2px,
    rgba(0, 0, 0, 0.08) 2px,
    rgba(0, 0, 0, 0.08) 4px
  );
  pointer-events: none;
}

// ── 内容 ──
.home-content {
  position: relative;
  z-index: 1;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
}

// ── Logo ──
.logo {
  position: relative;
}

.logo-line {
  width: 80px;
  height: 1px;
  background: $neon-cyan;
  margin: 0 auto 16px;
  box-shadow: 0 0 6px rgba($neon-cyan, 0.4);
}

.logo-title {
  font-family: $font-mono;
  font-size: 48px;
  color: $neon-cyan;
  letter-spacing: 12px;
  text-shadow: 0 0 20px rgba($neon-cyan, 0.3);
  margin: 0;
}

.logo-sub {
  font-family: $font-mono;
  font-size: 14px;
  color: $text-dim;
  letter-spacing: 8px;
  margin-top: 8px;
}

// ── Tagline ──
.tagline {
  font-size: 14px;
  color: $text-secondary;
  line-height: 2;
  letter-spacing: 2px;
}

// ── 菜单 ──
.menu {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 300px;
}

.menu-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 20px;
  background: transparent;
  border: 1px solid $slot-border;
  color: $text-primary;
  font-family: $font-mono;
  font-size: 15px;
  letter-spacing: 2px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;

  .btn-icon {
    width: 24px;
    text-align: center;
    font-size: 16px;
    color: $text-dim;
  }

  .btn-hint {
    margin-left: auto;
    font-size: 11px;
    color: $text-dim;
    letter-spacing: 1px;
  }

  &:hover:not(:disabled) {
    border-color: $neon-cyan;
    color: $neon-cyan;

    .btn-icon { color: $neon-cyan; }
    .btn-hint { color: $neon-cyan; }
  }

  &.primary {
    border-color: rgba($neon-cyan, 0.3);

    .btn-icon { color: $neon-cyan; }

    &:hover {
      border-color: $neon-cyan;
      background: rgba($neon-cyan, 0.05);
      box-shadow: 0 0 16px rgba($neon-cyan, 0.1);
    }
  }

  &.disabled {
    opacity: 0.3;
    cursor: default;
  }
}

// ── 底部 ──
.footer {
  font-size: 10px;
  color: $text-dim;
  letter-spacing: 1px;
  font-family: $font-mono;
}

.user-bar {
  position: absolute;
  top: 16px;
  right: 24px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-name {
  font-family: $font-mono;
  font-size: 12px;
  color: $text-secondary;
}

.user-logout {
  background: transparent;
  border: 1px solid rgba($slot-border, 0.5);
  color: $text-dim;
  font-family: $font-mono;
  font-size: 10px;
  padding: 2px 10px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s;

  &:hover { border-color: $neon-red; color: $neon-red; }
}
</style>
