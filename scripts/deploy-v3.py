#!/usr/bin/env python3
"""Deploy only the reviewed Arcade manifest; preserve all databases/protected paths."""
from pathlib import Path
import hashlib,json,os,subprocess,time,urllib.request,sqlite3
root=Path('/opt/play');stage=root/'.arcade-v3';backup=Path((stage/'backup-path').read_text());baseline=json.loads((backup/'baseline.json').read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
protected=json.loads((backup/'protected.json').read_text())
assert all(sha(root/p)==h for p,h in protected.items()),'Protected content drift before deployment'
assert sha(Path('/etc/nginx/conf.d/play.febro.id.conf'))==sha(backup/'nginx.conf')
with sqlite3.connect('file:/opt/play/storage/leaderboard/arcade.sqlite?mode=ro',uri=True) as src,sqlite3.connect(backup/'pre-deploy-latest.sqlite') as dst:
 src.backup(dst);assert dst.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
(backup/'checksums.json').write_text(json.dumps({p.name:sha(p) for p in backup.iterdir() if p.is_file() and p.name!='checksums.json'},indent=2))
changes=[]
for tree in ['public','services/leaderboard']:
 for p in (stage/tree).rglob('*'):
  if not p.is_file():continue
  rel=str(p.relative_to(stage))
  if rel=='public/art-studio.html':continue
  assert '/GhaffiLand/' not in rel
  if rel in protected:
   assert sha(p)==protected[rel], 'Protected staged asset changed';continue
  if rel not in baseline or sha(p)!=baseline[rel]:changes.append({'path':rel,'existed':rel in baseline,'sha256':sha(p)})
(backup/'deployment-manifest.json').write_text(json.dumps(changes,indent=2));(root/'docs/ARCADE_V3_BACKUP_PATH.txt').write_text(str(backup)+'\n')
def copy(rel):
 dest=root/rel;dest.parent.mkdir(parents=True,exist_ok=True);tmp=dest.with_name(dest.name+'.v3-tmp');tmp.write_bytes((stage/rel).read_bytes());os.chmod(tmp,0o644);os.replace(tmp,dest)
# Publish dependencies before entry documents; backend starts with dependencies present.
try:
 for item in changes:
  if not item['path'].endswith('.html'):copy(item['path'])
 subprocess.run(['sudo','-n','-u','ubuntu','env','PM2_HOME=/home/ubuntu/.pm2','PATH=/home/ubuntu/.nvm/versions/node/v22.23.2/bin:'+os.environ.get('PATH',''),'/usr/bin/pm2','restart','febro-arcade-api'],check=True,stdout=subprocess.DEVNULL)
 for i in range(30):
  try:
   with urllib.request.urlopen('http://127.0.0.1:3488/api/leaderboard/health',timeout=2) as r:assert r.status==200
   break
  except Exception:
   if i==29:raise
   time.sleep(.3)
 for item in changes:
  if item['path'].endswith('.html'):copy(item['path'])
 assert all(sha(root/p)==h for p,h in protected.items())
 assert all(sha(root/i['path'])==i['sha256'] for i in changes)
 print('Deployed and hash-verified',len(changes),'files. Only febro-arcade-api restarted.')
except Exception:
 subprocess.run(['python3',str(root/'scripts/rollback-v3.py')],check=True)
 raise
