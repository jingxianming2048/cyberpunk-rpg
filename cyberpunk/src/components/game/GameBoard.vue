<script setup>
import { ref } from 'vue'
import SceneView from './SceneView.vue'
import MapPanel from './MapPanel.vue'
import StatusPanel from './StatusPanel.vue'
import MessageBox from './MessageBox.vue'
import ChoicePanel from './ChoicePanel.vue'
import InputPanel from './InputPanel.vue'
import CombatPanel from './CombatPanel.vue'
import NetrunPanel from './NetrunPanel.vue'
import DiceRoller from './DiceRoller.vue'
import MenuOverlay from './MenuOverlay.vue'
import SaveManager from './SaveManager.vue'
import ImplantReplaceModal from './ImplantReplaceModal.vue'
import BadEndScreen from './BadEndScreen.vue'
import HumanGlitch from './HumanGlitch.vue'
import NpcBar from './NpcBar.vue'
import MessageLog from './MessageLog.vue'
import { useGameStore } from '@/stores/gameStore.js'
import { useChatStore } from '@/stores/chatStore.js'
import { useCharacterStore } from '@/stores/characterStore.js'
import { useImplantStore } from '@/stores/implantStore.js'
import { useWorldStore } from '@/stores/worldStore.js'
import { watch } from 'vue'

const game = useGameStore()
const chat = useChatStore()
const character = useCharacterStore()
const implant = useImplantStore()
const world = useWorldStore()

const showMenu = ref(false)
const menuPanel = ref(null)
const showSaveManager = ref(false)
const showExitConfirm = ref(false)
const showBadEnd = ref(false)
const introVisible = ref(!!world.introText)

// 检查点快照（最多保留 10 个）
const checkpointStack = chat.checkpointStack || ref([])

// 监听死亡/赛博精神病
watch(
  () => character.isDead || character.character.humanity <= 0,
  (dead) => { if (dead) showBadEnd.value = true }
)

function restoreCheckpoint() {
  const cp = checkpointStack.value.pop()
  if (cp) {
    game.$patch(cp.game)
    character.$patch(cp.character)
    implant.$patch(cp.implant)
    world.$patch(cp.world)
    character.character.status = 'alive'
    character.character.hp = Math.max(1, character.character.hp)
    showBadEnd.value = false
  }
}

function confirmExit() {
  const piniaKeys = ['game', 'character', 'implant', 'chat', 'world']
  piniaKeys.forEach(k => localStorage.removeItem(k))
  location.replace('/')
}

function dismissIntro() {
  world.introText = ''
  introVisible.value = false
}
</script>

<template>
  <div class="adv-board">
    <!-- 开场覆盖层 -->
    <Teleport to="body">
      <Transition name="intro-fade">
        <div v-if="introVisible && world.introText" class="intro-overlay" @click="dismissIntro">
          <div class="intro-card" @click.stop>
            <div class="intro-city">{{ world.world?.cityName || '新檀香山' }}</div>
            <div class="intro-era">{{ world.world?.era || '2089' }}</div>
            <div class="intro-divider"></div>
            <div class="intro-text">{{ world.introText }}</div>
            <button class="intro-start" @click="dismissIntro">▸ 开始</button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 左栏：像素地图 -->
    <aside class="adv-left">
      <MapPanel />
    </aside>

    <!-- 中栏：场景 + 叙事 + 交互 -->
    <main class="adv-center">
      <SceneView />
      <NpcBar />
      <MessageBox />
      <CombatPanel />
      <NetrunPanel />
      <ChoicePanel />
      <InputPanel />
    </main>

    <!-- 右栏：角色状态 + 义体 + 音乐 -->
    <aside class="adv-right">
      <StatusPanel @open-implants="showMenu = true; menuPanel = 'implants'" />
    </aside>

    <!-- 底部状态栏 -->
    <footer class="adv-footer">
      <div class="footer-left">
        <span v-if="world.chapterGoal" class="footer-goal">⚡ {{ world.chapterGoal }}</span>
        <span v-else class="footer-goal empty">赛博朋克 · 文字跑团</span>
      </div>
      <div class="footer-center">
        <div class="footer-hp" :class="{ low: character.character.hp < character.character.maxHp * 0.3 }">
          <span class="hp-label">HP</span>
          <div class="hp-track-sm">
            <div class="hp-fill-sm" :style="{ width: (character.character.hp / character.character.maxHp * 100) + '%' }"></div>
          </div>
          <span class="hp-num">{{ character.character.hp }}/{{ character.character.maxHp }}</span>
        </div>
      </div>
      <div class="footer-right">
        <span class="footer-stat">€${{ character.character.credits }}</span>
        <span class="footer-divider">|</span>
        <span class="footer-stat">声望 {{ character.character.streetCred }}</span>
        <span class="footer-divider">|</span>
        <span class="footer-stat">轮 {{ game.turn }}</span>
        <button class="footer-btn implant-btn" @click="showMenu = true; menuPanel = 'implants'">
          ⚙️ {{ implant.usedSlots }}/{{ implant.maxSlots }}
        </button>
        <button class="footer-btn" @click="showSaveManager = true">💾</button>
        <button class="footer-btn menu-btn" @click="showMenu = true">≡ 菜单</button>
      </div>
    </footer>

    <!-- 骰子 -->
    <DiceRoller />

    <!-- 菜单覆盖层 -->
    <MenuOverlay v-if="showMenu" :initialPanel="menuPanel" @close="showMenu = false; menuPanel = null" />

    <!-- 存档管理器 -->
    <SaveManager :visible="showSaveManager" @close="showSaveManager = false" />

    <!-- 义体替换 -->
    <ImplantReplaceModal
      :visible="chat.pendingImplant !== null"
      :newImplant="chat.pendingImplant"
      @close="chat.cancelReplaceImplant()"
      @replace="chat.confirmReplaceImplant($event)"
    />

    <!-- Bad End -->
    <BadEndScreen
      :visible="showBadEnd"
      @close="showBadEnd = false"
      @checkpoint="restoreCheckpoint"
      @title="confirmExit"
    />

    <!-- 人性视觉效果 -->
    <HumanGlitch />

    <!-- 浮动消息记录 -->
    <MessageLog />

    <!-- 返回确认 -->
    <Teleport to="body">
      <div v-if="showExitConfirm" class="exit-overlay" @click.self="showExitConfirm = false">
        <div class="exit-box">
          <p>确定要返回首页吗？</p>
          <p class="exit-warn">当前进度将丢失。建议先存档。</p>
          <div class="exit-actions">
            <button @click="confirmExit">确认返回</button>
            <button @click="showExitConfirm = false">取消</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.adv-board {
  height: 100%;
  display: grid;
  grid-template-columns: 280px 1fr 260px;
  grid-template-rows: 1fr auto;
  background: $bg-dark;
}

.adv-left {
  grid-column: 1; grid-row: 1;
  border-right: 1px solid $slot-border;
  overflow-y: auto;
  background: $bg-panel;
}

.adv-center {
  grid-column: 2; grid-row: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
}

.adv-right {
  grid-column: 3; grid-row: 1;
  border-left: 1px solid $slot-border;
  overflow-y: auto;
  background: $bg-panel;
}

.adv-footer {
  grid-column: 1 / -1; grid-row: 2;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 16px;
  background: $bg-panel;
  border-top: 1px solid $slot-border;
  flex-shrink: 0;
  font-family: $font-mono;
  font-size: 11px;
}

.footer-left {
  flex-shrink: 0;
}

.footer-center {
  flex: 1;
  display: flex;
  justify-content: center;
}

.footer-hp {
  display: flex;
  align-items: center;
  gap: 6px;

  .hp-label { font-size: 10px; color: $text-dim; letter-spacing: 1px; }

  .hp-track-sm {
    width: 64px; height: 4px;
    background: $slot-border;
    border-radius: 2px; overflow: hidden;
  }

  .hp-fill-sm {
    height: 100%;
    background: $neon-green;
    border-radius: 2px;
    transition: width 0.3s;
  }

  .hp-num { font-size: 10px; color: $text-secondary; }

  &.low {
    .hp-fill-sm { background: $neon-red; }
    .hp-num { color: $neon-red; }
  }
}

.footer-goal {
  color: $neon-yellow;
  letter-spacing: 1px;

  &.empty { color: $text-dim; }
}

.footer-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.footer-stat {
  color: $text-secondary;
}

.footer-divider {
  color: $text-dim;
}

.footer-btn {
  background: transparent;
  border: 1px solid $slot-border;
  color: $text-dim;
  font-family: $font-mono;
  font-size: 11px;
  padding: 2px 8px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s;

  &:hover {
    border-color: $neon-cyan;
    color: $neon-cyan;
  }

  &.menu-btn { letter-spacing: 1px; }

  &.implant-btn {
    color: $neon-magenta;
    border-color: rgba($neon-magenta, 0.25);
    &:hover {
      border-color: $neon-magenta;
      color: $neon-magenta;
      background: rgba($neon-magenta, 0.06);
    }
  }
}

// ── 返回确认 ──
.exit-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.exit-box {
  background: $bg-panel;
  border: 1px solid $slot-border;
  border-radius: 4px;
  padding: 24px;
  text-align: center;
  min-width: 300px;

  p { font-size: 14px; color: $text-primary; margin-bottom: 4px; }
  .exit-warn { font-size: 12px; color: $neon-red; margin-bottom: 16px; }
}

.exit-actions {
  display: flex;
  justify-content: center;
  gap: 10px;

  button {
    padding: 6px 20px;
    font-family: $font-mono;
    font-size: 12px;
    letter-spacing: 1px;
    cursor: pointer;
    background: transparent;
    border: 1px solid $slot-border;
    color: $text-secondary;
    transition: all 0.15s;

    &:first-child:hover { border-color: $neon-red; color: $neon-red; }
    &:last-child:hover { border-color: $neon-cyan; color: $neon-cyan; }
  }
}

// ── 开场覆盖层 ──
.intro-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.92);
  z-index: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.intro-card {
  max-width: 520px;
  width: 90%;
  padding: 48px 40px;
  text-align: center;
  cursor: default;
}

.intro-city {
  font-family: $font-mono;
  font-size: 28px;
  color: $neon-cyan;
  letter-spacing: 4px;
  text-shadow: 0 0 20px rgba($neon-cyan, 0.3);
}

.intro-era {
  font-family: $font-mono;
  font-size: 12px;
  color: $text-dim;
  margin-top: 6px;
  letter-spacing: 2px;
}

.intro-divider {
  width: 60px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba($neon-cyan, 0.4), transparent);
  margin: 24px auto;
}

.intro-text {
  font-size: 15px;
  line-height: 2;
  color: $text-secondary;
  text-align: left;
  white-space: pre-line;
  margin-bottom: 32px;
}

.intro-start {
  padding: 10px 40px;
  background: transparent;
  border: 1px solid $neon-cyan;
  color: $neon-cyan;
  font-family: $font-mono;
  font-size: 14px;
  letter-spacing: 3px;
  cursor: pointer;
  transition: all 0.3s;

  &:hover {
    background: rgba($neon-cyan, 0.1);
    box-shadow: 0 0 16px rgba($neon-cyan, 0.25);
    letter-spacing: 5px;
  }
}

.intro-fade-leave-active {
  transition: opacity 0.6s ease;
}

.intro-fade-leave-to {
  opacity: 0;
}
</style>
