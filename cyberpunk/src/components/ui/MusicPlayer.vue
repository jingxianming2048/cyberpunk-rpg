<script setup>
import { ref, computed } from 'vue'

const playlist = [
  { name: 'I Really Want to Stay at Your House', file: '/music/Samuel Kim,Lorien - I Really Want to Stay at Your House.mp3' },
  { name: 'Let You Down', file: '/music/Dawid Podsiadło - Let You Down.mp3' },
  { name: 'Little Stranger', file: '/music/Dawid Podsiadło - Little Stranger.mp3' },
  { name: '歳月-雲流れ-', file: '/music/Foxtail-Grass Studio - 歳月-雲流れ-.mp3' },
  { name: 'Counting Stars', file: '/music/Nujabes - Counting Stars.mp3' },
  { name: 'Gimnopedie nº 1', file: '/music/Paul Martinez,Erik Satie - Gimnopedie nº 1.mp3' },
  { name: 'Transmission', file: '/music/Roy Rosenfield - Transmission.mp3' },
  { name: '学園の記憶 (P3R ver.)', file: '/music/アトラスサウンドチーム - 学園の記憶 (P3R ver.).mp3' },
  { name: 'Merry Christmas Mr. Lawrence', file: '/music/坂本龍一 - Merry Christmas Mr. Lawrence.mp3' },
  { name: '致爱丽丝', file: '/music/天之籁音乐 - 贝多芬 钢琴曲《致爱丽丝》.mp3' },
  { name: '月の繭', file: '/music/奥井亜紀 - 月の繭.mp3' },
  { name: '潮鳴り', file: '/music/折戸伸治 - 潮鳴り.mp3' },
  { name: '爱丽丝1(勇者大战魔物娘)', file: '/music/在梦中窥视到的未来 - 爱丽丝1.mp3' },
  { name: '爱丽丝3(勇者大战魔物娘)', file: '/music/在梦中窥视到的未来 - 爱丽丝3.mp3' },
  { name: '平稳2(勇者大战魔物娘)', file: '/music/在梦中窥视到的未来 - 平稳2.mp3' },
  { name: 'Memoria 君の赴くままに', file: '/music/ALSTROeMERIA - Memoria 君の赴くままに.mp3' },
  { name: 'Outer Wilds', file: '/music/Andrew Prahlow - Outer Wilds.mp3' },
  { name: '夕立空', file: '/music/Ebi - 夕立空.mp3' },
  { name: '一号线', file: '/music/eufonius - 一号线.mp3' },
  { name: '鳥の詩', file: '/music/Lia - 鳥の詩.mp3' },
  { name: 'Emotional Sad Piano Music (Touch)', file: '/music/Mattia Cupelli - Emotional Sad Piano Music (Touch).mp3' },
  { name: 'Where Did Your Love Go', file: '/music/Dawid Podsiadło - Where Did Your Love Go.mp3' },
  { name: 'memory', file: '/music/Moye - 未知 - memory.mp3' },
  { name: '四季ノ唄', file: '/music/MINMI旻觅 - 四季ノ唄.mp3' },
  { name: 'Dragonsong', file: '/music/Susan Calloway - Dragonsong.mp3' }
]

const currentIndex = ref(0)
const isPlaying = ref(false)
const volume = ref(0.5)
const audio = ref(null)

const currentTrack = computed(() => playlist[currentIndex.value])

function play() {
  if (!audio.value) {
    audio.value = new Audio(currentTrack.value.file)
    audio.value.volume = volume.value
    audio.value.addEventListener('ended', next)
  }
  audio.value.play()
  isPlaying.value = true
}

function pause() {
  audio.value?.pause()
  isPlaying.value = false
}

function toggle() {
  isPlaying.value ? pause() : play()
}

function prev() {
  pause()
  currentIndex.value = (currentIndex.value - 1 + playlist.length) % playlist.length
  audio.value = null
  play()
}

function next() {
  pause()
  currentIndex.value = (currentIndex.value + 1) % playlist.length
  audio.value = null
  play()
}

function setVolume(e) {
  volume.value = parseFloat(e.target.value)
  if (audio.value) audio.value.volume = volume.value
}
</script>

<template>
  <div class="music-player">
    <div class="mp-header">♫ 音乐</div>
    <div class="mp-track" :title="currentTrack.name">
      {{ currentTrack.name }}
    </div>
    <div class="mp-controls">
      <button class="mp-btn" @click="prev" title="上一首">⏮</button>
      <button class="mp-btn mp-play" @click="toggle" :title="isPlaying ? '暂停' : '播放'">
        {{ isPlaying ? '⏸' : '▶' }}
      </button>
      <button class="mp-btn" @click="next" title="下一首">⏭</button>
      <div class="mp-volume">
        <span class="mp-vol-icon">🔊</span>
        <input
          type="range"
          min="0" max="1" step="0.05"
          :value="volume"
          @input="setVolume"
          class="mp-slider"
        />
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.music-player {
  padding: 10px 12px;
  border-top: 1px solid $slot-border;
}

.mp-header {
  font-family: $font-mono;
  font-size: 10px;
  color: $text-dim;
  letter-spacing: 1px;
  margin-bottom: 4px;
}

.mp-track {
  font-size: 11px;
  color: $text-secondary;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 6px;
}

.mp-controls {
  display: flex;
  align-items: center;
  gap: 4px;
}

.mp-btn {
  background: transparent;
  border: 1px solid rgba($slot-border, 0.6);
  color: $text-dim;
  font-size: 12px;
  padding: 2px 6px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s;

  &:hover { border-color: $neon-cyan; color: $neon-cyan; }

  &.mp-play { padding: 2px 8px; }
}

.mp-volume {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
}

.mp-vol-icon {
  font-size: 10px;
}

.mp-slider {
  width: 50px;
  height: 3px;
  -webkit-appearance: none;
  appearance: none;
  background: $slot-border;
  border-radius: 2px;
  outline: none;
  cursor: pointer;

  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 8px; height: 8px;
    background: $neon-cyan;
    border-radius: 50%;
    cursor: pointer;
  }
}
</style>
