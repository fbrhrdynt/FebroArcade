#!/usr/bin/env python3
"""Restore Arcade code while retaining ALL current player data and GhaffiLand."""
from pathlib import Path
import json,tarfile,os,subprocess,datetime,sys
root=Path('/opt/play');backup=Path((root/'docs/ARCADE_V3_BACKUP_PATH.txt').read_text().strip());manifest=json.loads((backup/'deployment-manifest.json').read_text());
if '--dry-run' in sys.argv:
 with tarfile.open(backup/'application.tar.gz') as archive:
  for item in manifest:
   assert 'GhaffiLand' not in item['path'] and item['path'].startswith(('public/','services/leaderboard/'))
   if item['existed']:assert archive.getmember(item['path']).isfile()
 print('Rollback archive and manifest verified:',len(manifest),'paths; no writes performed.');sys.exit(0)
quarantine=backup/('quarantine-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S'));quarantine.mkdir(mode=0o700)
with tarfile.open(backup/'application.tar.gz') as archive:
 for item in manifest:
  rel=item['path'];assert rel.startswith(('public/','services/leaderboard/')) and 'GhaffiLand' not in rel and '..' not in rel
  dest=root/rel
  if dest.exists():
   q=quarantine/rel;q.parent.mkdir(parents=True,exist_ok=True);os.replace(dest,q)
  if item['existed']:
   data=archive.extractfile(rel).read();tmp=dest.with_name(dest.name+'.rollback-tmp');tmp.write_bytes(data);os.chmod(tmp,0o644);os.replace(tmp,dest)
subprocess.run(['sudo','-n','-u','ubuntu','env','PM2_HOME=/home/ubuntu/.pm2','PATH=/home/ubuntu/.nvm/versions/node/v22.23.2/bin:'+os.environ.get('PATH',''),'/usr/bin/pm2','restart','febro-arcade-api'],check=True)
print('Code restored. Databases, credentials, and GhaffiLand were not restored or modified.')
