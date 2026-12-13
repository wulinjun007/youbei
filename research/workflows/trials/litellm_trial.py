#!/usr/bin/env python3
"""LiteLLM 路由试验：本地模型、故意断掉的远程模型、故障降级、鉴权。结果写 JSON。"""
import json, time, urllib.request, urllib.error
BASE = 'http://127.0.0.1:4001'
KEY = 'sk-trial'

def call(model, prompt='用一句话说明收到橙色预警后先核对什么。', key=KEY):
    body = json.dumps({'model': model, 'messages': [{'role': 'user', 'content': prompt}],
                       'max_tokens': 80, 'temperature': 0.2}).encode()
    headers = {'Content-Type': 'application/json'}
    if key:
        headers['Authorization'] = 'Bearer ' + key
    req = urllib.request.Request(BASE + '/v1/chat/completions', data=body, headers=headers)
    t0 = time.time()
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            d = json.loads(r.read().decode())
        return {'ok': True, 'seconds': round(time.time() - t0, 2), 'model': d.get('model'),
                'content': (d['choices'][0]['message'].get('content') or '')[:160]}
    except urllib.error.HTTPError as e:
        return {'ok': False, 'status': e.code, 'seconds': round(time.time() - t0, 2), 'body': e.read().decode()[:200]}
    except Exception as e:
        return {'ok': False, 'error': type(e).__name__, 'seconds': round(time.time() - t0, 2)}

r = {'local': call('local-qwen'), 'remote_broken_fallback': call('remote-broken'), 'no_key': call('local-qwen', key=None)}
json.dump(r, open('research/workflows/trials/litellm_results.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(r, ensure_ascii=False, indent=1))
