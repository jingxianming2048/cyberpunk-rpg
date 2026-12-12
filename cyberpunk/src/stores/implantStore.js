import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useImplantStore = defineStore('implant', () => {
  const implants = ref([])
  const maxSlots = 8

  const usedSlots = computed(() =>
    implants.value.reduce((sum, i) => sum + i.slots, 0)
  )

  const freeSlots = computed(() => maxSlots - usedSlots.value)

  const isFull = computed(() => usedSlots.value >= maxSlots)

  function addImplant(implant) {
    const used = usedSlots.value
    if (used + implant.slots > maxSlots) {
      return { blocked: true, needed: used + implant.slots - maxSlots }
    }
    implants.value.push(implant)
    return { blocked: false }
  }

  function upgradeImplant(id, updates) {
    const target = implants.value.find(i => i.id === id)
    if (target) Object.assign(target, updates)
  }

  function removeImplant(id) {
    implants.value = implants.value.filter(i => i.id !== id)
  }

  /** 使用主动义体，返回效果描述；耗尽了返回 null */
  function useImplant(id) {
    const target = implants.value.find(i => i.id === id)
    if (!target || !target.usable) return null
    if (target.useCharges === 0) return null
    if (target.useCharges > 0) target.useCharges--
    return target.useEffect
  }

  return {
    implants,
    maxSlots,
    usedSlots,
    freeSlots,
    isFull,
    addImplant,
    upgradeImplant,
    removeImplant,
    useImplant
  }
}, {
})
