"""从 AI 原始输出中提取【标记】—— 从 promptBuilder.js 移植"""

import re
import time


def parse_dm_annotations(raw: str) -> list[dict]:
    annotations = []

    # 【检定：属性 DC难度】
    for m in re.finditer(r'【检定：(\w+)\s+DC(\d+)】', raw):
        annotations.append({
            'type': 'check',
            'attribute': m.group(1),
            'dc': int(m.group(2))
        })

    # 【获得义体：名称|槽位|人性消耗|效果|来源|可使用|激活效果|次数|单次人性消耗】
    for m in re.finditer(r'【获得义体：(.+?)】', raw):
        parts = m.group(1).split('|')
        name = parts[0].strip() if len(parts) > 0 else ''
        try: slots = int(parts[1]) if len(parts) > 1 and parts[1].strip() else 1
        except ValueError: slots = 1
        try: humanity_cost = int(parts[2]) if len(parts) > 2 and parts[2].strip() else 5
        except ValueError: humanity_cost = 5
        effects_text = parts[3].strip() if len(parts) > 3 else ''
        origin = parts[4].strip() if len(parts) > 4 else ''
        usable = parts[5].strip() == 'true' if len(parts) > 5 else False
        use_effect = parts[6].strip() if len(parts) > 6 else ''
        try: use_charges = int(parts[7]) if len(parts) > 7 and parts[7].strip() else 0
        except ValueError: use_charges = 0
        try: use_humanity_cost = int(parts[8]) if len(parts) > 8 and parts[8].strip() else 0
        except ValueError: use_humanity_cost = 0

        # 从效果文本中提取结构化加值
        bonuses = {}
        attr_map = {'反射': 'reflex', '肉体': 'body', '技术': 'tech', '街头': 'street'}
        for label, key in attr_map.items():
            bm = re.search(rf'{label}\s*\+(\d+)', effects_text)
            if bm:
                try: bonuses[key] = int(bm.group(1))
                except ValueError: bonuses[key] = 0

        annotations.append({
            'type': 'implant',
            'implant': {
                'name': name,
                'type': 'experimental',
                'slots': slots,
                'humanityCost': humanity_cost,
                'effects': effects_text,
                'origin': origin,
                'flaw': '',
                'upgradeHint': '',
                'usable': usable,
                'useEffect': use_effect,
                'useCharges': use_charges,
                'useHumanityCost': use_humanity_cost,
                'bonuses': bonuses
            }
        })

    # 【人性变动：±数值】
    for m in re.finditer(r'【人性变动：([+-]?\d+)】', raw):
        annotations.append({
            'type': 'humanity_change',
            'amount': int(m.group(1))
        })

    # 【获得物品：名称|类型|描述】
    for m in re.finditer(r'【获得物品：(.+?)】', raw):
        parts = m.group(1).split('|')
        name = parts[0].strip() if len(parts) > 0 else ''
        item_type = parts[1].strip() if len(parts) > 1 else 'misc'
        description = parts[2].strip() if len(parts) > 2 else ''
        annotations.append({
            'type': 'item',
            'item': {
                'id': str(int(time.time() * 1000)) + 'x',
                'name': name,
                'type': item_type,
                'description': description,
                'quantity': 1,
                'origin': ''
            }
        })

    # 【信用点：±数值】
    for m in re.finditer(r'【信用点：([+-]?\d+)】', raw):
        annotations.append({
            'type': 'credit_change',
            'amount': int(m.group(1))
        })

    # 【声望：±数值】
    for m in re.finditer(r'【声望：([+-]?\d+)】', raw):
        annotations.append({
            'type': 'street_cred_change',
            'amount': int(m.group(1))
        })

    # 【世界词条：词条名|描述】
    for m in re.finditer(r'【世界词条：(.+?)】', raw):
        parts = m.group(1).split('|')
        term = parts[0].strip() if len(parts) > 0 else ''
        description = parts[1].strip() if len(parts) > 1 else ''
        annotations.append({
            'type': 'world_entry',
            'term': term,
            'description': description
        })

    # 【地点：名称|描述|available/locked/completed|所属区域】
    for m in re.finditer(r'【地点：(.+?)】', raw):
        parts = m.group(1).split('|')
        name = parts[0].strip() if len(parts) > 0 else ''
        description = parts[1].strip() if len(parts) > 1 else ''
        status = parts[2].strip() if len(parts) > 2 else 'available'
        zone = parts[3].strip() if len(parts) > 3 else ''
        annotations.append({
            'type': 'location',
            'name': name,
            'description': description,
            'status': status,
            'zone': zone
        })

    # 【章节目标：目标描述】
    for m in re.finditer(r'【章节目标：(.+?)】', raw):
        annotations.append({
            'type': 'chapter_goal',
            'goal': m.group(1).strip()
        })

    # 【敌人：名称|HP|AC|伤害表达式|距离(近战/远程)】
    for m in re.finditer(r'【敌人：(.+?)】', raw):
        parts = m.group(1).split('|')
        name = parts[0].strip() if len(parts) > 0 else ''
        try: hp_val = int(parts[1]) if len(parts) > 1 and parts[1].strip() else 10
        except ValueError: hp_val = 10
        try: ac_val = int(parts[2]) if len(parts) > 2 and parts[2].strip() else 12
        except ValueError: ac_val = 12
        damage = parts[3].strip() if len(parts) > 3 else '1d6'
        distance = parts[4].strip() if len(parts) > 4 else '近战'
        annotations.append({
            'type': 'enemy',
            'enemy': {
                'name': name,
                'hp': hp_val,
                'maxHp': hp_val,
                'ac': ac_val,
                'damage': damage,
                'distance': distance
            }
        })

    # 【战斗结束】
    for _ in re.finditer(r'【战斗结束】', raw):
        annotations.append({'type': 'combat_end'})

    # 【NPC：名称|身份|位置|印象】
    for m in re.finditer(r'【NPC：(.+?)】', raw):
        parts = m.group(1).split('|')
        name = parts[0].strip() if len(parts) > 0 else ''
        role = parts[1].strip() if len(parts) > 1 else ''
        location = parts[2].strip() if len(parts) > 2 else ''
        impression = parts[3].strip() if len(parts) > 3 else ''
        annotations.append({
            'type': 'npc',
            'name': name,
            'role': role,
            'location': location,
            'impression': impression
        })

    # 【章节完成】
    for _ in re.finditer(r'【章节完成】', raw):
        annotations.append({'type': 'chapter_complete'})

    # 【深潜：难度|轮次|奖励描述】
    for m in re.finditer(r'【深潜：(.+?)】', raw):
        parts = m.group(1).split('|')
        try: difficulty = int(parts[0]) if len(parts) > 0 and parts[0].strip() else 12
        except ValueError: difficulty = 12
        try: rounds = int(parts[1]) if len(parts) > 1 and parts[1].strip() else 3
        except ValueError: rounds = 3
        reward = parts[2].strip() if len(parts) > 2 else ''
        annotations.append({
            'type': 'deep_dive',
            'difficulty': difficulty,
            'rounds': rounds,
            'reward': reward
        })

    # 【深潜结束】
    for _ in re.finditer(r'【深潜结束】', raw):
        annotations.append({'type': 'deep_dive_end'})

    # 【选项：文本1|文本2|文本3】
    for m in re.finditer(r'【选项：(.+?)】', raw):
        choices = [s.strip() for s in m.group(1).split('|') if s.strip()]
        if choices:
            annotations.append({'type': 'option', 'choices': choices})

    # 【场景：名称|氛围描述】
    for m in re.finditer(r'【场景：(.+?)】', raw):
        parts = m.group(1).split('|')
        name = parts[0].strip() if len(parts) > 0 else ''
        description = parts[1].strip() if len(parts) > 1 else ''
        annotations.append({
            'type': 'scene',
            'name': name,
            'description': description
        })

    # 【NPC关系：NPC名|关系变化|原因】
    for m in re.finditer(r'【NPC关系：(.+?)】', raw):
        parts = m.group(1).split('|')
        name = parts[0].strip() if len(parts) > 0 else ''
        try: change = int(parts[1]) if len(parts) > 1 and parts[1].strip() else 0
        except ValueError: change = 0
        reason = parts[2].strip() if len(parts) > 2 else ''
        annotations.append({
            'type': 'npc_relationship',
            'name': name,
            'change': change,
            'reason': reason
        })

    # 【属性成长：属性名|+数值|原因】
    for m in re.finditer(r'【属性成长：(.+?)】', raw):
        parts = m.group(1).split('|')
        attribute = parts[0].strip() if len(parts) > 0 else ''
        try: amount = int(parts[1]) if len(parts) > 1 and parts[1].strip() else 1
        except ValueError: amount = 1
        reason = parts[2].strip() if len(parts) > 2 else ''
        annotations.append({
            'type': 'attribute_growth',
            'attribute': attribute,
            'amount': amount,
            'reason': reason
        })

    # 【在场NPC：名称|身份|去向】
    for m in re.finditer(r'【在场NPC：(.+?)】', raw):
        parts = m.group(1).split('|')
        name = parts[0].strip() if len(parts) > 0 else ''
        role = parts[1].strip() if len(parts) > 1 else ''
        leaving = parts[2].strip() == '离开' if len(parts) > 2 else False
        annotations.append({
            'type': 'active_npc',
            'name': name,
            'role': role,
            'leaving': leaving
        })

    return annotations
