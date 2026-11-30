from pathlib import Path
import sqlite3,json,hashlib,tarfile,re
root=Path('/opt/play');backup=Path((root/'docs/ARCADE_V3_BACKUP_PATH.txt').read_text().strip()) if (root/'docs/ARCADE_V3_BACKUP_PATH.txt').exists() else Path((root/'.arcade-v3/backup-path').read_text());result={}
for name,livePath in [('leaderboard','storage/leaderboard/arcade.sqlite'),('tribeworld','storage/tribeworld/tribeworld.sqlite')]:
 with sqlite3.connect(f'file:{backup}/{name}.sqlite?mode=ro',uri=True) as old,sqlite3.connect(f'file:{root}/{livePath}?mode=ro',uri=True) as live:
  tables=[r[0] for r in old.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")]
  summary={}
  for table in tables:
   cols=[r[1] for r in old.execute('PRAGMA table_info('+table+')')];rows=old.execute('SELECT * FROM '+table).fetchall();current=set(live.execute('SELECT '+','.join(cols)+' FROM '+table).fetchall());missing=[r for r in rows if r not in current]
   if missing and name=='leaderboard' and table in ['sessions','v2_sessions']:
    explained=[]
    for row in missing:
     mapping=dict(zip(cols,row));found=live.execute('SELECT '+','.join(cols)+' FROM '+table+' WHERE id=?',(mapping['id'],)).fetchone();assert found is not None
     changes=[cols[i] for i in range(len(cols)) if row[i]!=found[i]]
     assert changes==['finished_ms'] and mapping['finished_ms'] is None and found[cols.index('finished_ms')] is not None
     run=live.execute('SELECT 1 FROM runs WHERE id=? AND player_id=? AND game=?',(mapping['id'],mapping['player_id'],mapping['game'])).fetchone();assert run,'Session completion lacks its preserved score event';explained.append(mapping['game'])
    result['legitimateLiveSessionCompletions']=explained;missing=[]
   assert not missing,(name,table,len(missing),'rows changed; review legitimate live activity before assuming loss')
   summary[table]={'preserved':len(rows),'current':live.execute('SELECT count(*) FROM '+table).fetchone()[0]}
  assert live.execute('PRAGMA integrity_check').fetchone()[0]=='ok';assert not live.execute('PRAGMA foreign_key_check').fetchall();result[name]={'tables':summary,'integrity':'ok','foreignKeyErrors':0}
hashes=json.loads((backup/'protected.json').read_text());assert all(hashlib.sha256((root/p).read_bytes()).hexdigest()==h for p,h in hashes.items());result['protectedHashesMatched']=len(hashes)
assert (backup/'nginx.conf').read_bytes()==Path('/etc/nginx/conf.d/play.febro.id.conf').read_bytes();result['nginxUnchanged']=True
with tarfile.open(backup/'application.tar.gz') as archive:
 before=archive.extractfile('public/index.html').read().decode();after=(root/'public/index.html').read_text();pattern=r'<article class="game-card game-family".*?</article>';assert re.search(pattern,before,re.S).group(0)==re.search(pattern,after,re.S).group(0);result['ghaffilandCardUnchanged']=True
 assert archive.extractfile('public/assets/player-name.js').read()==(root/'public/assets/player-name.js').read_bytes();result['sharedGhaffiLandNamingClientUnchanged']=True
out=root/'.arcade-v3/qa';out.mkdir(exist_ok=True);(out/'preservation-results.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
