import {Art} from './Art';
import type {GhaffiMood} from './Ghaffi';
import {Ghaffi3D} from './Ghaffi3D';
/** Ghaffi guides every game: talks with the narrator, cheers on a right answer, thinks along on a miss. */
export function Guide({text,avatar=true,celebrate=false,mood}:{text:string;avatar?:boolean;celebrate?:boolean;mood?:GhaffiMood}){
 const m:GhaffiMood=mood||(celebrate?'cheer':'idle');
 return <div className={`guide ${celebrate?'celebrate':''}`}><div className="guide-avatar">{avatar?<Ghaffi3D variant="guide" mood={m} interactive={false} label="Ghaffi, teman belajar"/>:<Art name="star" size={64}/>}</div><div className="bubble" role="status" aria-live="polite">{text}</div></div>;}
