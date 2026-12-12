import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useWorldStore = defineStore('world', () => {
  const world = ref(null)
  const logEntries = ref([])
  const locations = ref([])
  const chapterGoal = ref('')
  const knownNpcs = ref([])
  const currentScene = ref(null)
  const activeNpcs = ref([])
  const introText = ref('')

  function setWorld(setting) {
    world.value = setting
  }

  function setScene(name, description) {
    currentScene.value = { name, description }
  }

  function setLocations(newLocations) {
    for (const loc of newLocations) {
      const existing = locations.value.find(l => l.name === loc.name)
      if (existing) {
        existing.status = loc.status
        existing.description = loc.description || existing.description
      } else {
        locations.value.push(loc)
      }
    }
  }

  function addLogEntry(term, description) {
    logEntries.value.push({ term, description, discoveredAt: Date.now() })
  }

  function addNpc(npc) {
    const existing = knownNpcs.value.find(n => n.name === npc.name)
    if (existing) {
      existing.role = npc.role || existing.role
      existing.location = npc.location || existing.location
      existing.impression = npc.impression || existing.impression
      existing.relationScore = existing.relationScore || 0
      existing.history = existing.history || []
      existing.metAt = Date.now()
    } else {
      knownNpcs.value.push({
        ...npc,
        relationScore: 0,
        history: [],
        metAt: Date.now()
      })
    }
  }

  function changeRelation(name, delta, reason) {
    let npc = knownNpcs.value.find(n => n.name === name)
    if (!npc) {
      npc = { name, role: '', location: '', impression: '', relationScore: 0, history: [], metAt: Date.now() }
      knownNpcs.value.push(npc)
    }
    npc.relationScore = (npc.relationScore || 0) + delta
    npc.history = npc.history || []
    npc.history.push({ change: delta, reason, timestamp: Date.now() })
  }

  function setActiveNpcs(npcs) { activeNpcs.value = npcs }

  function addActiveNpc(npc) {
    if (!activeNpcs.value.find(n => n.name === npc.name)) {
      activeNpcs.value.push(npc)
    }
  }

  function removeActiveNpc(name) {
    activeNpcs.value = activeNpcs.value.filter(n => n.name !== name)
  }

  return {
    world,
    logEntries,
    locations,
    chapterGoal,
    knownNpcs,
    currentScene,
    activeNpcs,
    introText,
    setWorld,
    setScene,
    setLocations,
    addLogEntry,
    addNpc,
    changeRelation,
    setActiveNpcs,
    addActiveNpc,
    removeActiveNpc
  }
}, {
})
