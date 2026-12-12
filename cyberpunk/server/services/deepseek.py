"""DeepSeek API 客户端"""

import os
import httpx

DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions'
MODEL = 'deepseek-chat'


def _role_to_api(role: str) -> str:
    if role in ('player', 'system'):
        return 'user'
    if role == 'dm':
        return 'assistant'
    return 'user'


async def chat(messages: list[dict], system_prompt: str,
               temperature: float, max_tokens: int) -> str:
    body = {
        'model': MODEL,
        'messages': [
            {'role': 'system', 'content': system_prompt},
            *[{
                'role': _role_to_api(m.get('role', 'user')),
                'content': m.get('rawContent') or m.get('content', '')
            } for m in messages]
        ],
        'temperature': temperature,
        'max_tokens': max_tokens
    }

    headers = {
        'Content-Type': 'application/json',
        'Authorization': f"Bearer {os.getenv('DEEPSEEK_KEY', '')}"
    }

    async with httpx.AsyncClient() as client:
        response = await client.post(DEEPSEEK_URL, json=body, headers=headers, timeout=120)
        if response.status_code != 200:
            err = response.text
            raise Exception(f'DeepSeek API error ({response.status_code}): {err}')
        data = response.json()
        return data['choices'][0]['message']['content']
