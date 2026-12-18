import {useEffect,useRef,useState} from 'react';
type Phase='ready'|'countdown'|'playing'|'paused'|'over';
export default function Skyhop(){
 const ref=useRef<HTMLCanvasElement>(null);const state=useRef({y:240,v:0,pipes:[] as {x:number,gap:number,passed:boolean}[],score:0,t:0});
 const [phase,setPhase]=useState<Phase>('ready');const [score,setScore]=useState(0);const [best,setBest]=useState(()=>Number(localStorage.getItem('nexora-skyhop-best')||0));const [count,setCount]=useState(3);
 const phaseRef=useRef(phase);phaseRef.current=phase;
 const flap=()=>{if(phaseRef.current==='playing')state.current.v=-390;};
 const start=()=>{state.current={y:240,v:0,pipes:[{x:560,gap:230,passed:false},{x:820,gap:300,passed:false}],score:0,t:0};setScore(0);setCount(3);setPhase('countdown');};
 useEffect(()=>{if(phase!=='countdown')return;const id=setInterval(()=>setCount(c=>{if(c<=1){clearInterval(id);setPhase('playing');return 0}return c-1}),550);return()=>clearInterval(id)},[phase]);
 useEffect(()=>{const cv=ref.current!;const ctx=cv.getContext('2d')!;let raf=0,last=performance.now();
  const draw=(now:number)=>{const dt=Math.min(.033,(now-last)/1000);last=now;const s=state.current;const W=900,H=540;
   if(phaseRef.current==='playing'){s.t+=dt;s.v+=980*dt;s.y+=s.v*dt;for(const p of s.pipes){p.x-=205*dt;if(!p.passed&&p.x<150){p.passed=true;s.score++;setScore(s.score)}}s.pipes=s.pipes.filter(p=>p.x>-90);if(s.pipes.length<3)s.pipes.push({x:Math.max(900,...s.pipes.map(p=>p.x+260)),gap:150+Math.random()*240,passed:false});
    const hit=s.y<22||s.y>H-72||s.pipes.some(p=>150+24>p.x&&150-24<p.x+74&&(s.y-20<p.gap-82||s.y+20>p.gap+82));
    if(hit){setPhase('over');setBest(b=>{const n=Math.max(b,s.score);localStorage.setItem('nexora-skyhop-best',String(n));return n})}}
   const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#171a35');sky.addColorStop(.65,'#27356b');sky.addColorStop(1,'#7658F6');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
   ctx.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<45;i++){ctx.beginPath();ctx.arc((i*173)%W,(i*61)%260,1.6,0,7);ctx.fill()}
   ctx.fillStyle='#11162b';for(let i=0;i<7;i++){const x=((i*180-(s.t*18)%180)+W)%W;ctx.beginPath();ctx.moveTo(x-120,H-55);ctx.lineTo(x,H-190-(i%3)*35);ctx.lineTo(x+130,H-55);ctx.fill()}
   for(const p of s.pipes){const grad=ctx.createLinearGradient(p.x,0,p.x+74,0);grad.addColorStop(0,'#178a55');grad.addColorStop(.45,'#35C98A');grad.addColorStop(1,'#116b43');ctx.fillStyle=grad;ctx.fillRect(p.x,0,74,p.gap-82);ctx.fillRect(p.x,p.gap+82,74,H-p.gap-137);ctx.fillStyle='#2bb673';ctx.fillRect(p.x-5,p.gap-108,84,28);ctx.fillRect(p.x-5,p.gap+82,84,28)}
   ctx.fillStyle='#0d1020';ctx.fillRect(0,H-55,W,55);ctx.fillStyle='#35C98A';ctx.fillRect(0,H-55,W,5);
   ctx.save();ctx.translate(150,s.y);ctx.rotate(Math.max(-.45,Math.min(.8,s.v/650)));ctx.fillStyle='#FFD166';ctx.beginPath();ctx.ellipse(0,0,27,21,0,0,7);ctx.fill();ctx.fillStyle='#F4A261';ctx.beginPath();ctx.ellipse(-8,5,17,11,-.5,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(11,-7,8,0,7);ctx.fill();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(14,-7,3.5,0,7);ctx.fill();ctx.fillStyle='#E76F51';ctx.beginPath();ctx.moveTo(24,-2);ctx.lineTo(39,3);ctx.lineTo(24,9);ctx.fill();ctx.restore();
   raf=requestAnimationFrame(draw)};raf=requestAnimationFrame(draw);return()=>cancelAnimationFrame(raf)},[]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.code==='Space'){e.preventDefault();if(phaseRef.current==='playing')flap();else if(phaseRef.current==='ready'||phaseRef.current==='over')start()}if(e.key.toLowerCase()==='p'&&phaseRef.current==='playing')setPhase('paused');else if(e.key.toLowerCase()==='p'&&phaseRef.current==='paused')setPhase('playing')};addEventListener('keydown',key);return()=>removeEventListener('keydown',key)},[]);
 return <div className="game-shell"><canvas ref={ref} width={900} height={540} onPointerDown={e=>{e.preventDefault();if(phase==='playing')flap()}} aria-label="SKYHOP"/>
  <div className="game-hud"><span>Puntos <b>{score}</b></span><span>Récord <b>{best}</b></span>{phase==='playing'&&<button onClick={()=>setPhase('paused')}>Pausa</button>}</div>
  {phase!=='playing'&&<div className="game-overlay">{phase==='countdown'?<><h2>{count}</h2><p>Prepárate…</p></>:phase==='paused'?<><h2>Pausa</h2><button className="primary" onClick={()=>setPhase('playing')}>Seguir jugando</button></>:phase==='over'?<><h2>Fin de la partida</h2><p>Puntuación {score} · Récord {best}</p><button className="primary" onClick={start}>Volver a jugar</button></>:<><h2>SKYHOP</h2><p>Espacio, clic o toca la pantalla para ascender.</p><button className="primary" onClick={start}>Jugar</button></>}</div>}
 </div>
}
