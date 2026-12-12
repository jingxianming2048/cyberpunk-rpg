"""POST /api/turn — 叙事生成 + 标记提取 + 合并"""

from flask import Blueprint, request, jsonify
from services.deepseek import chat
from prompts.narrative import build_narrative_prompt
from prompts.extraction import build_extraction_prompt
from utils.merge import merge_and_fallback

turn_bp = Blueprint('turn', __name__)


@turn_bp.route('/turn', methods=['POST'])
async def handle_turn():
    try:
        body = request.get_json(silent=True)
        if not body:
            return jsonify({'error': 'Invalid JSON'}), 400

        messages = body.get('messages')
        game_state = body.get('gameState')

        if not messages or not game_state:
            return jsonify({'error': 'Missing messages or gameState'}), 400

        # 调用 1：叙事生成
        narrative_prompt = build_narrative_prompt(game_state)
        narrative_text = await chat(messages, narrative_prompt, 0.8, 2048)

        # 调用 2：结构化提取
        extraction_prompt = build_extraction_prompt(narrative_text, game_state)
        extraction_text = await chat(
            [{'role': 'user', 'content': narrative_text}],
            extraction_prompt,
            0.3,
            1024
        )

        # 合并标记 + 兜底
        result = merge_and_fallback(narrative_text, extraction_text)

        return jsonify(result)

    except Exception as e:
        print(f'[/api/turn] Error: {e}')
        return jsonify({'error': str(e)}), 500
