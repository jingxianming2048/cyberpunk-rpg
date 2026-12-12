"""构建结构化提取 Prompt（调用 2 — 从叙事中提取游戏数据）"""


def build_extraction_prompt(narrative_text: str, gs: dict) -> str:
    char = gs.get('character') or {}
    world = gs.get('world') or {}
    turn = gs.get('turn', 0)
    caps = char.get('attributeCaps') or {'reflex': 5, 'body': 5, 'tech': 5, 'street': 5}

    existing_locs = '、'.join([l['name'] for l in gs.get('locations', [])]) or '无'
    existing_npcs = '、'.join([n['name'] for n in gs.get('activeNpcs', [])]) or '无'

    implants = char.get('implants', [])
    implant_desc = '、'.join([f"{i['name']}({i.get('effects', '')})" for i in implants]) or '无'

    return f"""你是一个游戏数据提取器。阅读下面的叙事文本，提取所有游戏机制相关数据。

# 输出格式（必须严格遵守，每条一行，不要有任何额外文字）

## 必须输出（绝不遗漏）：
【选项：行动1|行动2|行动3】← 根据叙事中的情境，给出 2~4 个玩家可以做的行动。必须输出。

## 条件输出（根据叙事内容判断）：
【在场NPC：名称|身份|】← 叙事中在场的每个 NPC。叙事提到了就必须输出。
【NPC：名称|身份|位置|印象】← 叙事中首次出现的 NPC 需要登记
【NPC关系：名称|±数值|原因】← 关系发生变化时输出
【场景：场景名|氛围描述】← 场景切换时输出
【地点：名称|描述|状态|区域】← 叙事中提到了可探索的地点。已存在：{existing_locs}
【检定：属性 DC难度】← DC: 10简单/12普通/15困难/18极难/20传奇
【敌人：名称|HP|AC|伤害表达式|距离】← 战斗开始时。距离：近战/远程
【战斗结束】← 敌人HP归零时
【获得义体：名称|槽位|人性消耗|效果|来源】← 获得新义体
【获得物品：名称|类型|描述】← 获得物品
【人性变动：±数值】← 人性变化
【信用点：±数值】← 信用点变动
【声望：±数值】← 声望变动
【属性成长：属性|±数值|原因】← 属性永久提升，每章最多1次
【世界词条：词条名|描述】← 发现关键世界观信息
【章节目标：目标描述】← 新章节开始时
【章节完成】← 章节目标达成时
【深潜：难度DC|轮次|奖励】← 进入深潜时
【深潜结束】← 深潜完成时

# 角色状态参考
{char.get('name', '?')} | 反射 {char.get('attributes', {}).get('reflex', 2)}（上限{caps.get('reflex', 5)}）| 肉体 {char.get('attributes', {}).get('body', 2)}（上限{caps.get('body', 5)}）| 技术 {char.get('attributes', {}).get('tech', 2)}（上限{caps.get('tech', 5)}）| 街头 {char.get('attributes', {}).get('street', 2)}（上限{caps.get('street', 5)}）
人性 {char.get('humanity', 100)}/100 | HP {char.get('hp', 20)}/{char.get('maxHp', 20)} | 护甲 {char.get('armor', 0)}
信用点 €${char.get('credits', 0)} | 声望 {char.get('streetCred', 0)} | 轮次 {turn}
已装义体：{implant_desc}
在场人物：{existing_npcs}

# 选项门控
需要特定属性的选项用 {{req:属性:数值}}，如「徒手掰开铁门{{req:body:4}}」
属性用 reflex/body/tech/street，声望用 rep。

# 叙事文本
{narrative_text}

# 请现在输出标记（只输出标记，不要任何其他文字）："""  # noqa: E501
