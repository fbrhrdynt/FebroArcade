import {describe,it,expect} from 'vitest';
import {compareVersions,planUpdate,type AppRelease} from '../src/services/native';

const rel=(web:string,minNative:number,versionCode=13):AppRelease=>({version:'0.12.0',versionCode,apk:'download/a.apk',size:1,date:'',notes:[],web:{version:web,zip:'download/web.zip',sha256:'x'.repeat(64),size:1,minNative}});
describe('in-app update plan',()=>{
 it('compares versions numerically',()=>{expect(compareVersions('0.12.1','0.12.0')).toBe(1);expect(compareVersions('0.10.0','0.9.9')).toBe(1);expect(compareVersions('0.12','0.12.0')).toBe(0);expect(compareVersions('0.11.9','0.12.0')).toBe(-1);});
 it('offers a web update without reinstall when the app is new enough',()=>{expect(planUpdate(rel('0.12.1',13),'0.12.0',13).kind).toBe('web');});
 it('offers nothing when current',()=>{expect(planUpdate(rel('0.12.0',13),'0.12.0',13).kind).toBe('none');});
 it('asks for the APK only when the Android part is too old',()=>{const p=planUpdate(rel('0.13.0',14,14),'0.12.0',13);expect(p.kind).toBe('apk');});
 it('never downgrades',()=>{expect(planUpdate(rel('0.11.0',13),'0.12.0',13).kind).toBe('none');});
});
