import { useAuthStore } from '@/stores/authStore.js'
import { BACKEND } from '@/config.js'

function headers() {
  const auth = useAuthStore()
  return auth.authHeaders()
}

/**
 * 获取当前用户所有存档摘要
 */
export async function getSaves() {
  const resp = await fetch(`${BACKEND}/api/saves`, { headers: headers() })
  if (!resp.ok) return new Array(5).fill(null)
  const list = await resp.json()
  // 映射到 5 槽格式
  const result = new Array(5).fill(null)
  for (const s of list) {
    if (s.slot >= 0 && s.slot < 5) {
      result[s.slot] = s
    }
  }
  return result
}

/**
 * 保存游戏到指定槽位
 */
export async function saveGame(slotIndex, gameState, characterState, implantState, chatState, worldState) {
  const summary = {
    characterName: characterState.character?.name || '未命名',
    turn: gameState.turn,
    location: gameState.world
      ? `${gameState.world.cityName} - ${gameState.world.district}`
      : '未知',
    humanity: characterState.character?.humanity ?? 100,
    humanityMax: characterState.character?.maxHumanity ?? 100
  }

  const resp = await fetch(`${BACKEND}/api/saves/${slotIndex}`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      name: `存档 ${slotIndex + 1}`,
      timestamp: Date.now(),
      summary,
      data: {
        game: JSON.parse(JSON.stringify(gameState)),
        character: JSON.parse(JSON.stringify(characterState)),
        implant: JSON.parse(JSON.stringify(implantState)),
        chat: JSON.parse(JSON.stringify(chatState)),
        world: JSON.parse(JSON.stringify(worldState))
      }
    })
  })
  if (!resp.ok) throw new Error('保存失败')
  return true
}

/**
 * 读取存档数据
 */
export async function loadSaveData(slotIndex) {
  const resp = await fetch(`${BACKEND}/api/saves/${slotIndex}`, { headers: headers() })
  if (!resp.ok) throw new Error('存档为空')
  const save = await resp.json()
  return save.data
}

/**
 * 删除存档
 */
export async function deleteSave(slotIndex) {
  await fetch(`${BACKEND}/api/saves/${slotIndex}`, {
    method: 'DELETE',
    headers: headers()
  })
}

/**
 * 格式化时间戳
 */
export function formatSaveTime(ts) {
  const d = new Date(ts)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
