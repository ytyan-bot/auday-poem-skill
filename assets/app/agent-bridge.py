"""Local handoff for the active agent. No model or subprocess invocation."""
import argparse,json,uuid
from pathlib import Path
from runtime_paths import LIBRARY
from creation_context import read_packet
root=LIBRARY/'notes/cards'
queue=root/'agent-requests'
p=argparse.ArgumentParser();p.add_argument('action',choices=['pending','read','complete']);p.add_argument('--id');p.add_argument('--text');p.add_argument('--visual',help='JSON: subject, secondary, relation, background');p.add_argument('--creative',help='JSON: topic, evidence; actual creative choice');a=p.parse_args()
if a.action=='pending':
 print(json.dumps([json.loads(f.read_text()) for f in queue.glob('*.json') if json.loads(f.read_text()).get('state') in ('pending','queued','dispatching')],ensure_ascii=False))
else:
 identity=str(uuid.UUID(a.id));path=queue/(identity+'.json');job=json.loads(path.read_text())
 if a.action=='read':print(json.dumps(read_packet(job),ensure_ascii=False))
 else:
  if not a.text or not a.text.strip():p.error('text required')
  if job['state']=='complete':
   print(json.dumps(job['version'],ensure_ascii=False));raise SystemExit(0)
  if job['state'] not in ('pending','queued','dispatching'):p.error('request is not pending')
  if a.text.strip() in job['request'].get('previousTexts',[]):p.error('作品与近期版本完全相同，请换构思后重写')
  choice=None
  if job['request'].get('creativePlan'):
   if not a.creative:p.error('需 --creative 保存实际题材及材料依据')
   choice=json.loads(a.creative)
   if not isinstance(choice,dict) or not all(isinstance(choice.get(k),str) and choice[k].strip() for k in ('topic','evidence')):p.error('creative 需 topic 和 evidence')
  visualRoot=root/'day-visuals';visualRoot.mkdir(exist_ok=True)
  visualPath=visualRoot/(job['request']['date']+'.json')
  visual=json.loads(visualPath.read_text()) if visualPath.exists() else None
  if job['request'].get('visualMode')=='simple-per-text':
   if not a.visual:p.error('新作品必须同时提供按文案选取的 --visual')
   candidate=json.loads(a.visual)
   if candidate.get('recipe') or candidate.get('relation') not in ('single','pair','accompaniment'):p.error('当前仅支持原素材简单拼接，不接受图层合成')
  if a.visual and (visual is None or job['request'].get('regenerateVisual') is True):
   visual=json.loads(a.visual)
   if visual.get('relation') not in ('keepsake','pair','correspondence','accompaniment','serving','single') or not isinstance(visual.get('subject'),str):p.error('invalid visual plan')
   visualPath.write_text(json.dumps(visual,ensure_ascii=False,indent=2))
  if visual is None:p.error('首次生成需 --visual 保存当天构图；不能从每一句作品重新猜素材')
  version=dict(job['request'],id=identity,text=a.text.strip(),creator='active-agent',visual=visual)

  if choice:version['creativeChoice']=choice
  (root/(identity+'.json')).write_text(json.dumps(version,ensure_ascii=False,indent=2))
  job.update(state='complete',version=version)
  temporary=path.with_suffix('.tmp');temporary.write_text(json.dumps(job,ensure_ascii=False,indent=2));temporary.replace(path)
  print(json.dumps({'id':identity,'state':'complete','version':version},ensure_ascii=False))
