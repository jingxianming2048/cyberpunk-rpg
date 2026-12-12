export function roll(dice) {
  const match = dice.match(/^(\d+)?d(\d+)$/i)
  if (!match) throw new Error(`无效骰子表达式: ${dice}`)

  const count = match[1] ? parseInt(match[1]) : 1
  const sides = parseInt(match[2])
  const details = []

  for (let i = 0; i < count; i++) {
    details.push(Math.floor(Math.random() * sides) + 1)
  }

  return {
    result: details.reduce((a, b) => a + b, 0),
    details
  }
}

export function check(attributeValue, dc, diceType = 'd20') {
  const { result: rolled } = roll(diceType)
  const total = rolled + attributeValue
  return {
    rolled,
    total,
    success: total >= dc
  }
}
