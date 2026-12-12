import { roll } from './diceService.js'

/**
 * 玩家攻击敌人（v1.1 距离系统）
 * @param {object} player
 * @param {object} enemy — 含 distance 字段 ('近战'|'远程')
 * @param {string|null} weaponDamage — 武器伤害表达式
 * @param {boolean} isRanged — 玩家是否使用远程武器
 */
export function playerAttack(player, enemy, weaponDamage, isRanged = false) {
  const dmg = weaponDamage || '1d4'
  const enemyDistance = enemy.distance || '近战'

  // 距离惩罚
  let distancePenalty = 0
  if (enemyDistance === '远程' && !isRanged) {
    // 近战武器打远程敌人 → 需先拉近距离
    return {
      hit: false,
      needsApproach: true,
      message: `敌人距离过远，需先拉近距离（反射 DC12）`
    }
  }
  if (enemyDistance === '近战' && isRanged) {
    distancePenalty = -3  // 远程武器打近战敌人 → 命中-3
  }

  const attackAttr = player.attributes.reflex
  const attackRoll = roll('d20')
  const total = attackRoll.result + attackAttr + distancePenalty
  const hit = total >= enemy.ac

  if (!hit) {
    return {
      hit: false,
      attackRoll: attackRoll.result,
      attackBonus: attackAttr,
      distancePenalty,
      total,
      enemyAc: enemy.ac,
      enemyDistance,
      message: `攻击未命中（d20=${attackRoll.result}+${attackAttr}${distancePenalty ? distancePenalty : ''}=${total}，需 ≥${enemy.ac}）`
    }
  }

  const damageRoll = roll(dmg)
  return {
    hit: true,
    attackRoll: attackRoll.result,
    attackBonus: attackAttr,
    distancePenalty,
    total,
    enemyAc: enemy.ac,
    enemyDistance,
    damageRoll: damageRoll.result,
    damageDetail: damageRoll.details,
    message: `命中！造成 ${damageRoll.result} 点伤害（d20=${attackRoll.result}+${attackAttr}${distancePenalty ? distancePenalty : ''}=${total}，伤害 ${dmg}=${damageRoll.result}）`
  }
}

/**
 * 敌人攻击玩家（带护甲减伤）
 */
export function enemyAttack(enemy, player) {
  const attackRoll = roll('d20')
  const enemyBonus = Math.floor(enemy.ac / 2)
  const total = attackRoll.result + enemyBonus
  const playerDc = 10 + (player.attributes?.reflex || 2)
  const hit = total >= playerDc

  if (!hit) {
    return { hit: false, message: `敌人攻击未命中（d20=${attackRoll.result}+${enemyBonus}=${total}，需 ≥${playerDc}）` }
  }

  const rawDamage = roll(enemy.damage || '1d6').result
  const armor = player.armor || 0
  const reduced = Math.max(0, rawDamage - armor)

  return {
    hit: true,
    raw: rawDamage,
    reduced,
    armor,
    message: armor > 0
      ? `敌人造成 ${rawDamage} 点伤害（护甲减伤 ${armor}，实际 ${reduced}）`
      : `敌人造成 ${rawDamage} 点伤害`
  }
}
