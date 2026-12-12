"""标记合并 + 智能兜底"""

import re
import random
from .parser import parse_dm_annotations


def merge_and_fallback(narrative_text: str, extraction_text: str) -> dict:
    extraction_annotations = parse_dm_annotations(extraction_text)
    narrative_annotations = parse_dm_annotations(narrative_text)

    # 调用 2 为主，调用 1 补充（去重）
    types = {a['type'] for a in extraction_annotations}
    for a in narrative_annotations:
        if a['type'] not in types:
            extraction_annotations.append(a)
            types.add(a['type'])

    # 兜底：提取后依然没有选项
    has_option = any(a['type'] == 'option' for a in extraction_annotations)
    has_check = any(a['type'] == 'check' for a in extraction_annotations)
    if not has_option and not has_check:
        extraction_annotations.append({
            'type': 'option',
            'choices': _build_context_fallback(narrative_text)
        })

    # 净叙事：去掉所有方括号标记
    clean_narrative = re.sub(r'【.*?】', '', narrative_text).strip()

    return {'narrative': clean_narrative, 'annotations': extraction_annotations}


def _build_context_fallback(narrative: str) -> list[str]:
    keywords = [
        (r'诊所|医生|维克多', ['走进诊所', '向医生求助', '在门口观察']),
        (r'酒吧|酒馆|米拉', ['走进酒吧', '向老板娘打听消息', '在吧台坐下']),
        (r'黑市|商人|老陈', ['浏览货物', '与商人讨价还价', '打听稀有义体']),
        (r'巷子|暗处|阴影', ['往深处走', '原路返回', '找个角落躲起来']),
        (r'门|房间|室内', ['推门进入', '在门口观察', '绕到侧面']),
        (r'街道|街头|路面', ['沿街前进', '观察周围', '寻找掩护']),
        (r'敌人|安保|无人机', ['继续攻击', '防御姿态', '寻找掩护']),
        (r'伤|血|疼痛', ['检查伤势', '寻找医疗帮助', '硬撑着继续']),
        (r'终端|屏幕|数据', ['继续操作终端', '下载数据', '拔线离开']),
    ]

    for pattern, choices in keywords:
        if re.search(pattern, narrative):
            return choices

    explore_pools = [
        ['继续前进', '观察周围', '检查装备'],
        ['环顾四周', '搜索附近区域', '打开通讯器查看消息'],
        ['找个地方坐下', '回忆当前的线索', '规划下一步行动'],
        ['检查武器状态', '联系最近的联络人', '扫描周边环境'],
        ['保持警觉', '找一个制高点观察', '向路人打听消息'],
    ]
    return random.choice(explore_pools)
