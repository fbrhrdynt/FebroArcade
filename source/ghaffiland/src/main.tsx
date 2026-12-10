import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import {isNative} from './services/native';
import './styles/theme.css';
import './styles/redesign.css';
class Boundary extends React.Component<{children:React.ReactNode},{failed:boolean}> {
 state={failed:false}; static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?<main><h1>Yuk, mulai lagi.</h1><p>Permainan terhenti. Muat ulang untuk kembali bermain.</p><button onClick={()=>location.reload()}>Buka kembali</button></main>:this.props.children;}
}
createRoot(document.getElementById('root')!).render(<Boundary><App/></Boundary>);
// offline support after the first visit (production over https only; the dev server stays uncached)
if(import.meta.env.PROD&&!isNative&&'serviceWorker' in navigator&&location.protocol==='https:')window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});});
