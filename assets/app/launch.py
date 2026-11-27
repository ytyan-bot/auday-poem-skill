"""Run from the host agent to bind this installation to its current Codex chat."""
import argparse,json,os,shutil,subprocess,sys,uuid
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--thread');p.add_argument('--manual',action='store_true');p.add_argument('--check',action='store_true');a=p.parse_args()
root=Path(__file__).resolve().parent
thread=a.thread or os.environ.get('CODEX_THREAD_ID');binary=shutil.which('codex')
if not a.manual:
 if not thread or not binary:raise SystemExit('当前宿主没有提供 Codex 对话 ID 或 codex；请由 Agent 传入 --thread，或使用 --manual 文件交接。不会另开模型会话。')
 thread=str(uuid.UUID(thread));check=subprocess.run([binary,'queue','--help'],capture_output=True,text=True,timeout=15)
 if check.returncode or '--thread' not in check.stdout:raise SystemExit('此 Codex 版本不支持 queue --thread；请更新 Codex 或使用 --manual。')
if a.check:print(json.dumps({'mode':'manual' if a.manual else 'codex.queue','library':str(__import__('runtime_paths').LIBRARY),'queueSupported':bool(binary and not a.manual)}));raise SystemExit(0)
binding=root/'agent-binding.local.json'
if a.manual:binding.write_text(json.dumps({'mode':'manual'}))
else:binding.write_text(json.dumps({'threadId':thread,'codexPath':binary}))
if sys.platform == 'darwin':
 helper=root/'SaveCard.app/Contents/MacOS/SaveCard'
 if not helper.exists():
  helper.parent.mkdir(parents=True,exist_ok=True)
  import plistlib
  (helper.parent.parent/'Info.plist').write_bytes(plistlib.dumps({'CFBundleExecutable':'SaveCard','CFBundleIdentifier':'local.auday.poem.savecard','CFBundleName':'每日诗笺保存','CFBundlePackageType':'APPL','LSUIElement':True}))
  subprocess.run(['swiftc',str(root/'save-panel.swift'),'-o',str(helper)],check=True)
subprocess.run([sys.executable,str(root/'server.py')],cwd=root,check=True)
