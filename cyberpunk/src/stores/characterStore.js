import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useCharacterStore = defineStore('character', () => {
  const character = ref({
    name: '',
    background: '',
    attributes: { reflex: 2, body: 2, tech: 2, street: 2 },
    humanity: 100,
    maxHumanity: 100,
    implants: [],
    maxImplants: 8,
    credits: 0,
    streetCred: 0,
    hp: 20,
    maxHp: 20,
    armor: 0,
    status: 'alive',  // alive | downed | dead
    items: [],
    attributeCaps: { reflex: 5, body: 5, tech: 5, street: 5 }
  })

  const equippedWeapon = ref(null)
  const deathCountdown = ref(0)
  const traumas = ref([])

  const humanityLevel = computed(() => {
    const h = character.value.humanity
    if (h >= 80) return 'normal'
    if (h >= 50) return 'detached'
    if (h > 0) return 'unstable'
    return 'psycho'
  })

  function getCheckBonus(attr) {
    if (character.value.status !== 'alive') return 0
    const base = character.value.attributes[attr]
    const implantBonus = character.value.implants.reduce((sum, imp) => {
      if (imp.bonuses && imp.bonuses[attr]) return sum + imp.bonuses[attr]
      const match = imp.effects?.match(new RegExp(`${attr}\\s*\\+?(\\d+)`))
      return sum + (match ? parseInt(match[1]) : 0)
    }, 0)
    const cap = character.value.attributeCaps?.[attr] ?? 5
    return Math.min(base + implantBonus, cap)
  }

  function initCharacter(name, background, attributes) {
    character.value.name = name
    character.value.background = background
    if (attributes) {
      character.value.attributes = { ...attributes }
    }
  }

  function updateAttribute(attr, delta) {
    const newVal = character.value.attributes[attr] + delta
    character.value.attributes[attr] = Math.max(0, Math.min(5, newVal))
  }

  function applyImplant(implant) {
    character.value.implants.push(implant)
    character.value.humanity -= implant.humanityCost
    if (character.value.humanity < 0) character.value.humanity = 0
  }

  function removeImplant(implantId) {
    const idx = character.value.implants.findIndex(i => i.id === implantId)
    if (idx === -1) return
    const implant = character.value.implants[idx]
    character.value.implants.splice(idx, 1)
    character.value.humanity = Math.min(
      character.value.maxHumanity,
      character.value.humanity + Math.floor(implant.humanityCost / 2)
    )
  }

  function changeHumanity(delta) {
    character.value.humanity = Math.max(0, Math.min(
      character.value.maxHumanity,
      character.value.humanity + delta
    ))
  }

  function addItem(item) {
    const existing = character.value.items.find(i => i.name === item.name)
    if (existing) {
      existing.quantity += item.quantity || 1
    } else {
      character.value.items.push({ ...item, id: item.id || Date.now().toString(36) })
    }
  }

  function removeItem(itemId, qty = 1) {
    const idx = character.value.items.findIndex(i => i.id === itemId)
    if (idx === -1) return
    character.value.items[idx].quantity -= qty
    if (character.value.items[idx].quantity <= 0) {
      // 如果卸载的是已装备武器，清除装备
      if (equippedWeapon.value?.id === itemId) {
        equippedWeapon.value = null
      }
      character.value.items.splice(idx, 1)
    }
  }

  function changeCredits(delta) {
    character.value.credits = Math.max(0, character.value.credits + delta)
  }

  function equipWeapon(itemId) {
    const weapon = character.value.items.find(i => i.id === itemId && i.type === 'weapon')
    if (weapon) equippedWeapon.value = weapon
  }

  function takeDamage(amount) {
    const reduced = Math.max(0, amount - character.value.armor)
    character.value.hp = Math.max(0, character.value.hp - reduced)
    if (character.value.hp <= 0) {
      character.value.status = 'downed'
    }
    return { raw: amount, reduced, armor: character.value.armor, currentHp: character.value.hp }
  }

  function healDamage(amount) {
    character.value.hp = Math.min(character.value.maxHp, character.value.hp + amount)
    if (character.value.hp > 0 && character.value.status === 'downed') {
      character.value.status = 'alive'
    }
  }

  const isDead = computed(() => character.value.status === 'dead'
    || (character.value.humanity <= 0 && character.value.status !== 'setup'))
  const isDowned = computed(() => character.value.status === 'downed')

  function markDowned() {
    character.value.status = 'downed'
    deathCountdown.value = 3
  }

  function tickDeathCountdown() {
    if (deathCountdown.value > 0) {
      deathCountdown.value--
      if (deathCountdown.value <= 0) {
        character.value.status = 'dying'
      }
    }
  }

  function addTrauma() {
    const pool = [
      { name: '神经损伤', description: '右臂间歇性震颤，射击时偶尔失控', penalty: { reflex: -1 } },
      { name: '内脏破裂', description: '未经修复的肝脏损伤，每次剧烈运动都带来钝痛', penalty: { body: -1 } },
      { name: '记忆损伤', description: '部分记忆丢失，有时想不起上一分钟的事', penalty: { tech: -1 } },
      { name: '面部疤痕', description: '让人不安的外貌，陌生人会多看你几眼', penalty: { street: -1 } }
    ]
    const trauma = pool[Math.floor(Math.random() * pool.length)]
    traumas.value.push(trauma)
    // 扣属性上限（而非当前值）—— 属性可通过义体增强，但自然上限被压低
    for (const [attr, delta] of Object.entries(trauma.penalty)) {
      if (character.value.attributeCaps) {
        character.value.attributeCaps[attr] = Math.max(1, (character.value.attributeCaps[attr] || 5) + delta)
      }
    }
    return trauma
  }

  function revive(hpAmount) {
    if (character.value.status === 'downed' && hpAmount > 0) {
      character.value.hp = hpAmount
      character.value.status = 'alive'
      deathCountdown.value = 0
      addTrauma()
    }
  }

  return {
    character,
    equippedWeapon,
    deathCountdown,
    traumas,
    humanityLevel,
    getCheckBonus,
    initCharacter,
    updateAttribute,
    applyImplant,
    removeImplant,
    changeHumanity,
    addItem,
    removeItem,
    changeCredits,
    equipWeapon,
    takeDamage,
    healDamage,
    isDead,
    isDowned,
    markDowned,
    tickDeathCountdown,
    addTrauma,
    revive
  }
}, {
})
