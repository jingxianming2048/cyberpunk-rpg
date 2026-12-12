import { defineStore } from 'pinia'
import { ref } from 'vue'
import { parseDMAnnotations } from '@/services/promptBuilder.js'
import { postTurn } from '@/services/aiService.js'
import { useGameStore } from '@/stores/gameStore.js'
import { useCharacterStore } from '@/stores/characterStore.js'
import { useImplantStore } from '@/stores/implantStore.js'
import { useWorldStore } from '@/stores/worldStore.js'

export const useChatStore = defineStore('chat', () => {
  const messages = ref([])
  const isLoading = ref(false)
  const pendingImplant = ref(null)
  const typingComplete = ref(true)
  const checkpointStack = ref([])

  function makeId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  }

  function addMessage(role, content, annotations = []) {
    messages.value.push({
      id: makeId(),
      role,
      content,
      rawContent: content,
      annotations,
      timestamp: Date.now()
    })
  }

  function playerSays(text) {
    addMessage('player', text)
  }

  // ─── 标记副作用处理 ───

  function applyAnnotationSideEffects(annotations) {
    const character = useCharacterStore()
    const implantStore = useImplantStore()
    const game = useGameStore()
    const world = useWorldStore()

    for (const anno of annotations) {
      switch (anno.type) {
        case 'implant': {
          const imp = anno.implant
          const implant = {
            ...imp,
            id: Date.now().toString(36),
            createdAt: Date.now(),
            acquiredAt: game.turn
          }
          const result = implantStore.addImplant(implant)
          if (result.blocked) {
            pendingImplant.value = implant
          } else {
            character.applyImplant(implant)
          }
          break
        }
        case 'humanity_change':
          character.changeHumanity(anno.amount)
          break

        case 'item':
          character.addItem(anno.item)
          break

        case 'credit_change':
          character.changeCredits(anno.amount)
          break

        case 'street_cred_change':
          character.character.streetCred = Math.max(0, character.character.streetCred + anno.amount)
          break

        case 'world_entry':
          world.addLogEntry(anno.term, anno.description)
          break

        case 'location':
          world.setLocations([{ name: anno.name, description: anno.description, status: anno.status, zone: anno.zone }])
          break

        case 'chapter_goal':
          world.chapterGoal = anno.goal
          break

        case 'chapter_complete':
          world.chapterGoal = ''
          world.locations = []
          addMessage('system', '章节完成。')
          break

        case 'npc':
          world.addNpc({
            name: anno.name,
            role: anno.role,
            location: anno.location,
            impression: anno.impression
          })
          world.addActiveNpc({ name: anno.name, role: anno.role, location: anno.location })
          break

        case 'active_npc':
          if (anno.leaving) {
            world.removeActiveNpc(anno.name)
          } else {
            world.addActiveNpc({ name: anno.name, role: anno.role, location: '' })
          }
          break

        case 'scene':
          world.setScene(anno.name, anno.description)
          break

        case 'option':
          // 选项由 ChoicePanel 消费，这里不处理
          break

        case 'enemy': {
          game.startCombat(anno.enemy)
          break
        }

        case 'combat_end': {
          game.endCombat()
          break
        }

        case 'npc_relationship': {
          world.changeRelation(anno.name, anno.change, anno.reason)
          break
        }

        case 'attribute_growth': {
          const attrLabels = { reflex: '反射', body: '肉体', tech: '技术', street: '街头' }
          character.updateAttribute(anno.attribute, anno.amount)
          const label = attrLabels[anno.attribute] || anno.attribute
          addMessage('system', `【属性成长】${label} ${anno.amount > 0 ? '+' : ''}${anno.amount} — ${anno.reason}`)
          break
        }

        case 'deep_dive': {
          game.startNetrun(anno.difficulty, anno.rounds, anno.reward)
          break
        }

        case 'deep_dive_end': {
          game.endNetrun()
          break
        }

        case 'check':
          break
      }
    }

    game.advanceTurn()
  }

  // ─── 义体替换 ───

  function confirmReplaceImplant(oldImplantId) {
    const implantStore = useImplantStore()
    const character = useCharacterStore()

    implantStore.removeImplant(oldImplantId)
    character.removeImplant(oldImplantId)

    if (pendingImplant.value) {
      const result = implantStore.addImplant(pendingImplant.value)
      if (!result.blocked) {
        character.applyImplant(pendingImplant.value)
      }
      pendingImplant.value = null
    }
  }

  function cancelReplaceImplant() {
    pendingImplant.value = null
  }

  // ─── 消息处理 ───

  // dmResponds 保留用于 SetupWizard 的 hook 文本处理，不包含兜底（后端已做）
  async function dmResponds(text) {
    const annotations = parseDMAnnotations(text)
    const clean = text.replace(/【.*?】/g, '').trim()
    addMessage('dm', clean, annotations)
    applyAnnotationSideEffects(annotations)
  }

  async function sendMessage(text) {
    // 兜底：战斗中敌人 HP 已归零但未结束战斗
    const game = useGameStore()
    if (game.combat.active && game.combat.enemy && game.combat.enemy.hp <= 0) {
      game.endCombat()
      addMessage('system', '敌人已被击败。')
    }

    // 推入检查点快照
    const snapGame = useGameStore()
    const snapChar = useCharacterStore()
    const snapImplant = useImplantStore()
    const snapWorld = useWorldStore()
    checkpointStack.value.push({
      game: JSON.parse(JSON.stringify(snapGame.$state)),
      character: JSON.parse(JSON.stringify(snapChar.$state)),
      implant: JSON.parse(JSON.stringify(snapImplant.$state)),
      world: JSON.parse(JSON.stringify(snapWorld.$state))
    })
    if (checkpointStack.value.length > 10) checkpointStack.value.shift()

    playerSays(text)
    isLoading.value = true
    try {
      const game = useGameStore()
      const char = useCharacterStore()
      const world = useWorldStore()

      // 上下文：保留第一条 + 最近 30 条
      const all = messages.value
      let context = []
      if (all.length > 1) {
        context.push(all[0])
        const recent = all.slice(-30)
        for (const m of recent) {
          if (m.id !== all[0].id) context.push(m)
        }
      } else {
        context = all
      }

      // 构建 gameState 传给后端
      const gameState = {
        world: world.world || { cityName: '夜之城', district: '下城区', background: '街头小子', debt: '未知', era: '2077', extraNotes: '' },
        character: JSON.parse(JSON.stringify(char.character)),
        turn: game.turn,
        combat: game.combat,
        currentScene: world.currentScene,
        activeNpcs: world.activeNpcs,
        locations: world.locations,
        chapterGoal: world.chapterGoal
      }

      // 单次调用后端（叙事 + 标记提取 + 合并 + 兜底全在服务端）
      const result = await postTurn(context, gameState)

      // 后端返回的 annotations 已包含所有标记 + 兜底
      addMessage('dm', result.narrative, result.annotations)
      applyAnnotationSideEffects(result.annotations)

    } catch (err) {
      console.error('AI 调用失败:', err)
      addMessage('system', 'AI DM 暂时离线，请稍后再试。')
    } finally {
      isLoading.value = false
    }
  }

  function clearHistory() {
    messages.value = []
  }

  return {
    messages,
    isLoading,
    pendingImplant,
    typingComplete,
    checkpointStack,
    sendMessage,
    addMessage,
    playerSays,
    dmResponds,
    clearHistory,
    confirmReplaceImplant,
    cancelReplaceImplant
  }
}, {
})
