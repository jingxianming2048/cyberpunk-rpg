import { BACKEND } from '@/config.js'

/**
 * 发送游戏回合请求到后端
 * @param {Array} messages — 上下文消息列表
 * @param {object} gameState — { world, character, turn, combat, currentScene, activeNpcs, locations }
 * @returns {Promise<{ narrative: string, annotations: Array }>}
 */
export async function postTurn(messages, gameState) {
  const response = await fetch(`${BACKEND}/api/turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, gameState })
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`Backend error (${response.status}): ${err}`)
  }

  return response.json()
}
