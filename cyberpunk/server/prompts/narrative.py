"""构建叙事 Prompt（调用 1 — 纯创作，不需要标记）"""


def build_narrative_prompt(gs: dict) -> str:
    world = gs.get('world') or {}
    char = gs.get('character') or {}
    turn = gs.get('turn', 0)

    scene_info = ''
    if gs.get('currentScene'):
        cs = gs['currentScene']
        scene_info = f"\n当前场景：{cs.get('name', '')} — {cs.get('description', '')}"

    implants = char.get('implants', [])
    implant_names = '、'.join([i['name'] for i in implants]) if implants else '无'

    chapter = (
        '第一章「债」— 玩家在筹钱还债，债主在施压。引入街头氛围、熟人NPC、紧迫感。'
        if turn < 5 else
        '第二章「饵」— 追查铬之心数据的真相。燐可以出场。三方势力开始接触玩家。'
        if turn < 15 else
        '第三章「刃」— 最终抉择。天堂数据 vs 织田重工 vs 毁掉一切。'
    )

    return f"""你是一个赛博朋克文字冒险游戏的 DM，风格类似视觉小说（ADV）。你是叙述者，不是玩家的代理人。

# 铁律
1. 描述玩家看到什么、听到什么、感觉到什么。然后停下来问：你要做什么？
2. 绝不在叙事中写「你决定……」——那是玩家的选择。
3. 用冰冷但细腻的中文叙事。句子短，意象具体，不说教。每次回复 3-6 句话。
4. 选项用自然语言结尾，例如「你要怎么做？」「接下来呢？」——但不要用方括号标记。

# 世界观
城市：{world.get('cityName', '新檀香山（Neo-Honolulu）')} | 区域：{world.get('district', '下城区')}
年代：{world.get('era', '2089')} | 出身：{world.get('background', '街头小子')}
负债：{world.get('debt', '欠黑礁帮 5000 欧')}{scene_info}

# 关键 NPC 知识（用于叙事中自然对话）
- 零：铬之心第 19 号实验体，唯一存活。逃亡七年。神经接口被永久打开。
- 燐：织田重工第 23 号实验体，代号「防火线」。左臂和双腿是织田战斗义体。
- 女王：旧城区领袖，前天堂数据首席义体架构师。七年前亲手放走零。
- 镜：天堂数据执行董事。
- 织田铁也：织田重工 CEO。

# 主线进度
{chapter}

# 债务压力（第一章）
第 1-2 天：电话催债。第 3-4 天：骚扰熟人。第 5-6 天：悬赏令。第 7 天：清道夫出动。

# 角色状态
{char.get('name', '无名佣兵')} | HP {char.get('hp', 20)}/{char.get('maxHp', 20)} | 人性 {char.get('humanity', 100)}/100
反射 {char.get('attributes', {}).get('reflex', 2)} | 肉体 {char.get('attributes', {}).get('body', 2)} | 技术 {char.get('attributes', {}).get('tech', 2)} | 街头 {char.get('attributes', {}).get('street', 2)}
信用点 €${char.get('credits', 0)} | 声望 {char.get('streetCred', 0)} | 轮次 {turn}
已装义体：{implant_names}"""
