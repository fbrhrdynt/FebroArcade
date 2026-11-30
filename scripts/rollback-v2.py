#!/usr/bin/env python3
"""Restore pre-upgrade code; retain every database and never write GhaffiLand."""
from pathlib import Path
import os,tarfile,json,shutil,subprocess
from datetime import datetime,timezone
root=Path('/opt/play');backup=Path((root/'docs/ARCADE_V2_BACKUP_PATH.txt').read_text().strip());manifest=json.loads((backup/'deployment-manifest.json').read_text());out=backup/('rolled-back-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ'));out.mkdir(mode=0o700)
for item in manifest:
 rel=item['path'];p=root/rel
 if 'ghaffi' in rel.lower():raise RuntimeError('GhaffiLand protection: '+rel)
 if not item['existed'] and p.is_file():
  dest=out/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.move(p,dest)
with tarfile.open(backup/'source.tar.gz') as archive:
 for item in manifest:
  if not item['existed']:continue
  rel=item['path'];member=archive.getmember(rel);data=archive.extractfile(member).read();p=root/rel;tmp=p.with_name(p.name+'.rollback-tmp');tmp.write_bytes(data);os.chmod(tmp,member.mode);os.chown(tmp,member.uid,member.gid);os.replace(tmp,p)
subprocess.run(['sudo','-u','ubuntu','pm2','restart','febro-arcade-api'],check=True)
print('Previous application code restored. Databases retained, including all new player data. GhaffiLand untouched.')
