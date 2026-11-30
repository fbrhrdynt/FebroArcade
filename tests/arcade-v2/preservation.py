#!/usr/bin/env python3
"""Read-only proof that the pre-upgrade data and protected game assets remain intact."""
from pathlib import Path
import sqlite3,json,hashlib,tarfile,re
root=Path('/opt/play');backup=Path((root/'docs/ARCADE_V2_BACKUP_PATH.txt').read_text().strip());result={}
with sqlite3.connect(f'file:{backup}/leaderboard/arcade.sqlite?mode=ro',uri=True) as old,sqlite3.connect('file:/opt/play/storage/leaderboard/arcade.sqlite?mode=ro',uri=True) as live:
 for table,keys in [('players',['id']),('runs',['id']),('bests',['player_id','game','mode']),('sessions',['id'])]:
  cols=[r[1] for r in old.execute('pragma table_info('+table+')')];rows=old.execute('select '+','.join(cols)+' from '+table).fetchall()
  for row in rows:
   found=live.execute('select '+','.join(cols)+' from '+table+' where '+' AND '.join(k+'=?' for k in keys),[row[cols.index(k)] for k in keys]).fetchone();assert found==row,(table,row)
  result[table]={'preserved':len(rows),'current':live.execute('select count(*) from '+table).fetchone()[0]}
 result['integrity']=live.execute('pragma integrity_check').fetchone()[0];assert result['integrity']=='ok';result['foreignKeyErrors']=live.execute('pragma foreign_key_check').fetchall();assert not result['foreignKeyErrors']
with tarfile.open(backup/'source.tar.gz') as archive:
 for game in ['skyhop','snake','orbit-run','tribeworld','hoof-hustle','octo-ascent']:
  p='public/'+game+'/game.js';assert (root/p).read_bytes()==archive.extractfile(p).read(),p
 result['existingGameMechanicsUnchanged']=True
 before=archive.extractfile('public/index.html').read().decode();after=(root/'public/index.html').read_text();pattern=r'<article class="game-card game-family".*?</article>';assert re.search(pattern,before,re.S).group(0)==re.search(pattern,after,re.S).group(0);result['ghaffilandCardUnchanged']=True
hashes=json.loads((backup/'baseline.json').read_text())['ghaffiland'];assert all(hashlib.sha256((root/p).read_bytes()).hexdigest()==h for p,h in hashes.items());result['ghaffilandFileHashes']=len(hashes)
with sqlite3.connect(f'file:{backup}/tribeworld/tribeworld.sqlite?mode=ro',uri=True) as old,sqlite3.connect('file:/opt/play/storage/tribeworld/tribeworld.sqlite?mode=ro',uri=True) as live:
 for table in ['accounts','sessions','saves']:assert old.execute('select * from '+table).fetchall()==live.execute('select * from '+table).fetchall()
 result['tribeworldDataUnchanged']=True
out=root/'.arcade-v2/test-output';out.mkdir(parents=True,exist_ok=True);(out/'preservation-results.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
