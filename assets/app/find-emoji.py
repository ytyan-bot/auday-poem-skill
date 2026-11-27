import json,re,sys
from pathlib import Path
raw=(Path(__file__).parent/'pink-art.js').read_text();catalog=json.JSONDecoder().raw_decode(raw.split('const emojiCatalog=',1)[1])[0]
query=' '.join(sys.argv[1:]).strip().casefold()
if not query:raise SystemExit('请输入关键词')
hits=[r for r in catalog if query in json.dumps(r,ensure_ascii=False).casefold()]
print(json.dumps([{'key':r['key'],'label':r['label'],'file':r['file']} for r in hits[:24]],ensure_ascii=False,indent=2))
