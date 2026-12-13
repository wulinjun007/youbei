#!/usr/bin/env python3
"""LangGraph 真实试验：本地 Ollama 起草 → 规则审阅 → 人工批准/退回；SQLite checkpoint 恢复。
不联网；模型在本机 11434。结果写入 langgraph_results.json。"""
import json, os, time, urllib.request
from typing import TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.sqlite import SqliteSaver

OLLAMA = 'http://127.0.0.1:11434/api/chat'
MODEL = 'qwen2.5-coder:7b'
TASK = ('把这条预警改写成三条行动和求助入口，不新增事实：'
        '“市气象台 18:40 发布暴雨橙色预警，预计未来 3 小时本市西部降雨量将达 50 毫米以上。”')
FALLBACK = ('1. 核对发布单位（市气象台）、时间（18:40）和范围（本市西部）。\n'
            '2. 不要外出，避开地下空间和低洼地带。\n'
            '3. 留意属地政府的停课、停业、转移指令。\n'
            '求助：110（有人被困）、120（有人受伤）、12345（不紧急）。\n'
            '来源：市气象台 18:40 预警（本地降级模板，未经模型）。')

calls = {'draft': 0}

class S(TypedDict, total=False):
    task: str
    draft: str
    review: str
    decision: str
    final: str
    timed_out: bool

def call_ollama(prompt):
    body = json.dumps({'model': MODEL, 'stream': False,
                       'messages': [{'role': 'user', 'content': prompt}],
                       'options': {'num_predict': 220, 'temperature': 0.2}}).encode()
    req = urllib.request.Request(OLLAMA, data=body, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=90) as r:
        data = json.loads(r.read().decode())
    return (data.get('message') or {}).get('content', '').strip()

def draft(state: S):
    calls['draft'] += 1
    if os.environ.get('SIMULATE_TIMEOUT') == '1':
        return {'draft': FALLBACK, 'timed_out': True, 'decision': None}
    try:
        return {'draft': call_ollama(state['task']), 'timed_out': False, 'decision': None}
    except Exception as e:
        return {'draft': FALLBACK + '\n（模型超时：%s）' % type(e).__name__, 'timed_out': True}

def review(state: S):
    d = state.get('draft', '')
    issues = []
    if not any(k in d for k in ('110', '120', '119')):
        issues.append('缺少求助入口')
    if not any(k in d for k in ('来源', '发布单位', '市气象台')):
        issues.append('缺少来源')
    if '保证' in d:
        issues.append('出现保证性表述')
    return {'review': '；'.join(issues) if issues else '通过'}

def human(state: S):
    return {}

def finalize(state: S):
    return {'final': state.get('draft', '') + '\n\n[审阅] ' + state.get('review', '')}

g = StateGraph(S)
g.add_node('draft', draft); g.add_node('review', review); g.add_node('human', human); g.add_node('finalize', finalize)
g.add_edge(START, 'draft'); g.add_edge('draft', 'review'); g.add_edge('review', 'human')
g.add_conditional_edges('human', lambda s: 'finalize' if s.get('decision') == 'approve' else 'draft',
                        {'finalize': 'finalize', 'draft': 'draft'})
g.add_edge('finalize', END)

results = {}
with SqliteSaver.from_conn_string('research/workflows/trials/checkpoints.sqlite') as cp:
    graph = g.compile(checkpointer=cp, interrupt_before=['human'])
    t0 = time.time()
    cfg = {'configurable': {'thread_id': 't1'}}
    s = graph.invoke({'task': TASK}, cfg)
    results['first_interrupt'] = {'seconds': round(time.time() - t0, 2), 'draft_calls': calls['draft'],
                                  'review': s.get('review'), 'draft_len': len(s.get('draft', '')),
                                  'at_human': s.get('decision') is None}
    graph.update_state(cfg, {'decision': 'approve'})
    t1 = time.time()
    s2 = graph.invoke(None, cfg)
    results['resume_approve'] = {'seconds': round(time.time() - t1, 2), 'draft_calls': calls['draft'],
                                 'has_final': bool(s2.get('final')), 'no_redraft': calls['draft'] == 1}

    cfg2 = {'configurable': {'thread_id': 't2'}}
    graph.invoke({'task': TASK}, cfg2)
    before = calls['draft']
    graph.update_state(cfg2, {'decision': 'reject'})
    s3 = graph.invoke(None, cfg2)
    results['reject_loop'] = {'draft_calls_before': before, 'draft_calls_after': calls['draft'],
                              'redrafted': calls['draft'] == before + 1, 'again_at_human': s3.get('decision') is None}

os.environ['SIMULATE_TIMEOUT'] = '1'
with SqliteSaver.from_conn_string('research/workflows/trials/checkpoints.sqlite') as cp:
    graph2 = g.compile(checkpointer=cp, interrupt_before=['human'])
    cfg3 = {'configurable': {'thread_id': 't3'}}
    s4 = graph2.invoke({'task': TASK}, cfg3)
    results['timeout_fallback'] = {'timed_out': s4.get('timed_out'), 'review': s4.get('review'),
                                   'uses_fallback': '降级模板' in s4.get('draft', '')}
    graph2.update_state(cfg3, {'decision': 'approve'})
    s5 = graph2.invoke(None, cfg3)
    results['timeout_final'] = {'has_final': bool(s5.get('final')), 'timed_out': s5.get('timed_out')}

json.dump({'model': MODEL, 'task': TASK, 'results': results, 'total_draft_calls': calls['draft']},
          open('research/workflows/trials/langgraph_results.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(results, ensure_ascii=False, indent=1))
