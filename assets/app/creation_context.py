"""Local, content-preserving context packet; no model calls or private data in repo."""
import hashlib
import json
import re
from pathlib import Path
from runtime_paths import LIBRARY
ROOT = Path(__file__).resolve().parent

def sections(text):
    return {m.group(1): m.group(2).strip() for m in re.finditer(r'^## ([^\n]+)\n(.*?)(?=^## |\Z)', text, re.M | re.S)}

def build_context(request):
    day = request['date']
    from datetime import date
    date.fromisoformat(day)
    sources = sorted((LIBRARY / 'records' / day / 'reflection').glob('*.md'))
    inputs = sources + [ROOT/'CREATION-RULES.md', ROOT/'三种体裁Prompt.md', ROOT/'pink-art.js', Path(__file__)]
    stamp = [(str(p), p.stat().st_mtime_ns, p.stat().st_size) for p in inputs]
    signature = hashlib.sha256(json.dumps([stamp,request.get('type'),request.get('keywords','')],ensure_ascii=False).encode()).hexdigest()
    cache = LIBRARY/'notes/cards/context-cache'/f'{day}-{signature}.json'
    if cache.exists():
        result = json.loads(cache.read_text()); result['cacheHit'] = True; return result
    materials = []
    for p in sources:
        raw = p.read_text()
        body = re.search(r'## Text\s*\n```text\n(.*?)\n```',raw,re.S)
        if body: materials.append({'source':str(p),'text':body.group(1)})
    if not materials:
        raise ValueError('当天没有可读取的 Auday 原始每日回顾，请先同步；不能凭空创作。')
    prompts = sections((ROOT/'三种体裁Prompt.md').read_text())
    genre = '古诗' if request.get('type')=='诗词' else request.get('type','哲言')
    text = '\n'.join(m['text'] for m in materials) + '\n' + request.get('keywords','')
    catalog = json.JSONDecoder().raw_decode((ROOT/'pink-art.js').read_text().split('const emojiCatalog=',1)[1])[0]
    hits = []
    for item in catalog:
        names = [item.get('label','')]
        for field in ('cn','aliases'):
            value=item.get(field,[])
            names.extend(value if isinstance(value,list) else [value])
        matches=[n for n in names if isinstance(n,str) and len(n)>=2 and n.casefold() in text.casefold()]
        if matches and (ROOT/item['file']).exists():
            hits.append((max(map(len,matches)),{'key':item['key'],'label':item.get('label','')}))
    hits.sort(key=lambda x:-x[0])
    candidates=[];seen=set()
    for _, item in hits:
        if item['label'] in seen:continue
        seen.add(item['label']);candidates.append(item)
        if len(candidates)==16:break
    result = {'rulesVersion':signature[:12], 'rules':(ROOT/'CREATION-RULES.md').read_text(),
              'writing':prompts['固定公共提示词']+'\n'+prompts[genre+'专用提示词'],
              'materials':materials,'emojiCandidates':candidates,
              'candidateNote':'候选仅为本地词面匹配，不限定意象。按新作品选择；无合适项时运行 find-emoji.py 关键词检索全库。',
              'cacheHit':False}
    cache.parent.mkdir(parents=True,exist_ok=True)
    # Cache contains only immutable source/rules, never prior texts or a generated answer.
    import os, tempfile
    fd,tmp=tempfile.mkstemp(dir=cache.parent,suffix='.tmp')
    with os.fdopen(fd,'w') as out:json.dump(result,out,ensure_ascii=False)
    Path(tmp).replace(cache)
    return result

def read_packet(job):
    if job['state']=='complete':
        return {'id':job['id'],'state':'complete','version':job['version']}
    if job['state'] not in ('queued','pending','dispatching'):return job
    return {'id':job['id'],'state':job['state'],'request':job['request'],
            'context':build_context(job['request'])}
