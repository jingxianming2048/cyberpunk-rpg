import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useGameStore = defineStore('game', () => {
  const phase = ref('setup')
  const turn = ref(0)
  const combat = ref({ active: false, enemy: null })
  const netrun = ref({ active: false, difficulty: 10, roundsTotal: 3, roundsCompleted: 0, reward: '' })

  function setWorld(setting) {
    phase.value = 'playing'
  }

  function advanceTurn() {
    turn.value++
  }

  function startCombat(enemy) {
    combat.value = { active: true, enemy: { ...enemy } }
  }

  function updateEnemyHp(hp) {
    if (combat.value.enemy) combat.value.enemy.hp = hp
  }

  function endCombat() {
    combat.value = { active: false, enemy: null }
  }

  function startNetrun(difficulty, rounds, reward) {
    netrun.value = { active: true, difficulty, roundsTotal: rounds, roundsCompleted: 0, reward }
  }

  function netrunProgress() {
    netrun.value.roundsCompleted++
  }

  function endNetrun() {
    netrun.value = { active: false, difficulty: 10, roundsTotal: 3, roundsCompleted: 0, reward: '' }
  }

  return {
    phase,
    turn,
    combat,
    netrun,
    setWorld,
    advanceTurn,
    startCombat,
    updateEnemyHp,
    endCombat,
    startNetrun,
    netrunProgress,
    endNetrun
  }
}, {
})
