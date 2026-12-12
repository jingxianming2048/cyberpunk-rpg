/**
 * 从 AI 原始输出中提取 【标记】
 */
export function parseDMAnnotations(raw) {
  const annotations = []

  // 【检定：属性 DC难度】
  const checkRegex = /【检定：(\w+)\s+DC(\d+)】/g
  let match
  while ((match = checkRegex.exec(raw)) !== null) {
    annotations.push({
      type: 'check',
      attribute: match[1],
      dc: parseInt(match[2])
    })
  }

  // 【获得义体：名称|槽位|人性消耗|效果|来源|可使用|激活效果|次数|单次人性消耗】
  const implantRegex = /【获得义体：(.+?)】/g
  while ((match = implantRegex.exec(raw)) !== null) {
    const parts = match[1].split('|')
    const [name, slots, humanityCost, effects, origin, usableStr, useEffect, useCharges, useHumanityCost] = parts
    const effectsText = effects?.trim() || ''
    // 从效果文本中提取结构化加值
    const bonuses = {}
    const attrMap = { '反射': 'reflex', '肉体': 'body', '技术': 'tech', '街头': 'street' }
    for (const [label, key] of Object.entries(attrMap)) {
      const m = effectsText.match(new RegExp(`${label}\\s*\\+(\\d+)`))
      if (m) bonuses[key] = parseInt(m[1])
    }
    annotations.push({
      type: 'implant',
      implant: {
        name: name.trim(),
        type: 'experimental',
        slots: parseInt(slots) || 1,
        humanityCost: parseInt(humanityCost) || 5,
        effects: effectsText,
        origin: origin?.trim() || '',
        flaw: '',
        upgradeHint: '',
        usable: usableStr?.trim() === 'true',
        useEffect: useEffect?.trim() || '',
        useCharges: parseInt(useCharges) || 0,
        useHumanityCost: parseInt(useHumanityCost) || 0,
        bonuses
      }
    })
  }

  // 【人性变动：±数值】
  const humanityRegex = /【人性变动：([+-]?\d+)】/g
  while ((match = humanityRegex.exec(raw)) !== null) {
    annotations.push({
      type: 'humanity_change',
      amount: parseInt(match[1])
    })
  }

  // 【获得物品：名称|类型|描述】
  const itemRegex = /【获得物品：(.+?)】/g
  while ((match = itemRegex.exec(raw)) !== null) {
    const parts = match[1].split('|')
    const [name, type, description] = parts
    annotations.push({
      type: 'item',
      item: {
        id: Date.now().toString(36),
        name: name.trim(),
        type: type?.trim() || 'misc',
        description: description?.trim() || '',
        quantity: 1,
        origin: ''
      }
    })
  }

  // 【信用点：±数值】
  const creditRegex = /【信用点：([+-]?\d+)】/g
  while ((match = creditRegex.exec(raw)) !== null) {
    annotations.push({
      type: 'credit_change',
      amount: parseInt(match[1])
    })
  }

  // 【声望：±数值】
  const repRegex = /【声望：([+-]?\d+)】/g
  while ((match = repRegex.exec(raw)) !== null) {
    annotations.push({
      type: 'street_cred_change',
      amount: parseInt(match[1])
    })
  }

  // 【世界词条：词条名|描述】
  const worldEntryRegex = /【世界词条：(.+?)】/g
  while ((match = worldEntryRegex.exec(raw)) !== null) {
    const parts = match[1].split('|')
    const [term, description] = parts
    annotations.push({
      type: 'world_entry',
      term: term.trim(),
      description: description?.trim() || ''
    })
  }

  // 【地点：名称|描述|available/locked/completed|所属区域】
  const locationRegex = /【地点：(.+?)】/g
  while ((match = locationRegex.exec(raw)) !== null) {
    const parts = match[1].split('|')
    const [name, description, status, zone] = parts
    annotations.push({
      type: 'location',
      name: name.trim(),
      description: description?.trim() || '',
      status: status?.trim() || 'available',
      zone: zone?.trim() || ''
    })
  }

  // 【章节目标：目标描述】
  const chapterGoalRegex = /【章节目标：(.+?)】/g
  while ((match = chapterGoalRegex.exec(raw)) !== null) {
    annotations.push({
      type: 'chapter_goal',
      goal: match[1].trim()
    })
  }

  // 【敌人：名称|HP|AC|伤害表达式|距离(近战/远程)】
  const enemyRegex = /【敌人：(.+?)】/g
  while ((match = enemyRegex.exec(raw)) !== null) {
    const parts = match[1].split('|')
    const [name, hp, ac, damage, distance] = parts
    annotations.push({
      type: 'enemy',
      enemy: {
        name: name.trim(),
        hp: parseInt(hp) || 10,
        maxHp: parseInt(hp) || 10,
        ac: parseInt(ac) || 12,
        damage: damage?.trim() || '1d6',
        distance: distance?.trim() || '近战'
      }
    })
  }

  // 【战斗结束】
  const combatEndRegex = /【战斗结束】/g
  while ((match = combatEndRegex.exec(raw)) !== null) {
    annotations.push({ type: 'combat_end' })
  }

  // 【NPC：名称|身份|位置|印象】
  const npcRegex = /【NPC：(.+?)】/g
  while ((match = npcRegex.exec(raw)) !== null) {
    const parts = match[1].split('|')
    const [name, role, location, impression] = parts
    annotations.push({
      type: 'npc',
      name: name.trim(),
      role: role?.trim() || '',
      location: location?.trim() || '',
      impression: impression?.trim() || ''
    })
  }

  // 【章节完成】
  const chapterCompleteRegex = /【章节完成】/g
  while ((match = chapterCompleteRegex.exec(raw)) !== null) {
    annotations.push({ type: 'chapter_complete' })
  }

  // 【深潜：难度|轮次|奖励描述】
  const deepDiveRegex = /【深潜：(.+?)】/g
  while ((match = deepDiveRegex.exec(raw)) !== null) {
    const parts = match[1].split('|')
    const [difficulty, rounds, reward] = parts
    annotations.push({
      type: 'deep_dive',
      difficulty: parseInt(difficulty) || 12,
      rounds: parseInt(rounds) || 3,
      reward: reward?.trim() || ''
    })
  }

  // 【深潜结束】
  const deepDiveEndRegex = /【深潜结束】/g
  while ((match = deepDiveEndRegex.exec(raw)) !== null) {
    annotations.push({ type: 'deep_dive_end' })
  }

  // 【选项：文本1|文本2|文本3】
  const optionRegex = /【选项：(.+?)】/g
  while ((match = optionRegex.exec(raw)) !== null) {
    const choices = match[1].split('|').map(s => s.trim()).filter(Boolean)
    if (choices.length > 0) {
      annotations.push({ type: 'option', choices })
    }
  }

  // 【场景：名称|氛围描述】
  const sceneRegex = /【场景：(.+?)】/g
  while ((match = sceneRegex.exec(raw)) !== null) {
    const parts = match[1].split('|')
    const [name, description] = parts
    annotations.push({
      type: 'scene',
      name: name.trim(),
      description: description?.trim() || ''
    })
  }

  // 【NPC关系：NPC名|关系变化|原因】
  const npcRelRegex = /【NPC关系：(.+?)】/g
  while ((match = npcRelRegex.exec(raw)) !== null) {
    const parts = match[1].split('|')
    annotations.push({
      type: 'npc_relationship',
      name: parts[0].trim(),
      change: parseInt(parts[1]) || 0,
      reason: parts[2]?.trim() || ''
    })
  }

  // 【属性成长：属性名|+数值|原因】
  const attrGrowthRegex = /【属性成长：(.+?)】/g
  while ((match = attrGrowthRegex.exec(raw)) !== null) {
    const parts = match[1].split('|')
    annotations.push({
      type: 'attribute_growth',
      attribute: parts[0].trim(),
      amount: parseInt(parts[1]) || 1,
      reason: parts[2]?.trim() || ''
    })
  }

  // 【在场NPC：名称|身份|去向】
  const activeNpcRegex = /【在场NPC：(.+?)】/g
  while ((match = activeNpcRegex.exec(raw)) !== null) {
    const parts = match[1].split('|')
    const [name, role, leaving] = parts
    annotations.push({
      type: 'active_npc',
      name: name.trim(),
      role: role?.trim() || '',
      leaving: leaving?.trim() === '离开'
    })
  }

  return annotations
}

