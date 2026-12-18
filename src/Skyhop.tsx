import {useEffect,useRef,useState} from 'react';
import {Maximize,Minimize,Pause,Play,RotateCcw} from 'lucide-react';
type Phase='ready'|'countdown'|'playing'|'paused'|'over';
export default function Skyhop({onGameOver}:{onGameOver?:(score:number)=>void}){
 const ref=useRef<HTMLCanvasElement>(null);const shellRef=useRef<HTMLDivElement>(null);const dims=useRef({W:900,H:540});const submitted=useRef(false);const [portrait,setPortrait]=useState(()=>innerHeight>innerWidth);
 const state=useRef({y:270,v:0,pipes:[{x:648,gap:243,passed:false},{x:908,gap:313,passed:false}],score:0,t:0});
 const [phase,setPhase]=useState<Phase>('ready');const [score,setScore]=useState(0);
 const [pseudoFs,setPseudoFs]=useState(false);const [nativeFs,setNativeFs]=useState(false);const [best,setBest]=useState(()=>{try{const n=Number(window.localStorage.getItem('nexora-skyhop-best')||0);return Number.isFinite(n)&&n>=0?n:0}catch{return 0}});const [count,setCount]=useState(3);
 const phaseRef=useRef(phase);phaseRef.current=phase;const pseudoFsRef=useRef(false);const onGameOverRef=useRef(onGameOver);onGameOverRef.current=onGameOver;
 const flap=()=>{if(phaseRef.current==='playing')state.current.v=-390};
 const start=()=>{submitted.current=false;const {W,H}=dims.current;state.current={y:H/2,v:0,pipes:[{x:W*.72,gap:H*.45,passed:false},{x:W*.72+260,gap:H*.58,passed:false}],score:0,t:0};setScore(0);setCount(3);setPhase('countdown')};
 useEffect(()=>{if(phase!=='countdown')return;const id=setInterval(()=>setCount(c=>{if(c<=1){clearInterval(id);setPhase('playing');return 0}return c-1}),550);return()=>clearInterval(id)},[phase]);
 useEffect(()=>{const onVis=()=>{if(document.hidden&&phaseRef.current==='playing')setPhase('paused')};document.addEventListener('visibilitychange',onVis);return()=>document.removeEventListener('visibilitychange',onVis)},[]);
 useEffect(()=>{const update=()=>{const p=innerHeight>innerWidth;const next=p?{W:540,H:760}:{W:900,H:540};const previous=dims.current;if(previous.W&&previous.H&&(previous.W!==next.W||previous.H!==next.H)){const sx=next.W/previous.W,sy=next.H/previous.H;const s=state.current;s.y=Math.max(24,Math.min(next.H-72,s.y*sy));s.pipes=s.pipes.map(pipe=>({...pipe,x:pipe.x*sx,gap:pipe.gap*sy}))}setPortrait(p);dims.current=next;if(ref.current){ref.current.width=next.W;ref.current.height=next.H}};update();addEventListener('resize',update);addEventListener('orientationchange',update);return()=>{removeEventListener('resize',update);removeEventListener('orientationchange',update)}},[]);
 useEffect(()=>{const cv=ref.current!;const ctx=cv.getContext('2d')!;let raf=0,last=performance.now();
  const draw=(now:number)=>{const dt=Math.min(.033,(now-last)/1000);last=now;const s=state.current;const {W,H}=dims.current;const birdX=W<700?W*.26:150;
   if(phaseRef.current==='playing'){s.t+=dt;s.v+=980*dt;s.y+=s.v*dt;
    for(const p of s.pipes){p.x-=205*dt;if(!p.passed&&p.x<birdX){p.passed=true;s.score++;setScore(s.score)}}
    s.pipes=s.pipes.filter(p=>p.x>-90);
    if(s.pipes.length<3)s.pipes.push({x:Math.max(W,...s.pipes.map(p=>p.x+260)),gap:130+Math.random()*Math.max(120,H-300),passed:false});
    const hit=s.y<22||s.y>H-72||s.pipes.some(p=>birdX+24>p.x&&birdX-24<p.x+74&&(s.y-20<p.gap-82||s.y+20>p.gap+82));
    if(hit){setPhase('over');if(!submitted.current){submitted.current=true;onGameOverRef.current?.(s.score)}setBest(b=>{const n=Math.max(b,s.score);try{window.localStorage.setItem('nexora-skyhop-best',String(n))}catch{/* Récord de sesión si el navegador bloquea el almacenamiento. */}return n})}}
   const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#17233f');sky.addColorStop(.55,'#28506f');sky.addColorStop(1,'#58a6a0');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
   const sun=ctx.createRadialGradient(745,92,8,745,92,150);sun.addColorStop(0,'rgba(255,226,160,.95)');sun.addColorStop(.18,'rgba(255,205,120,.55)');sun.addColorStop(1,'rgba(255,205,120,0)');ctx.fillStyle=sun;ctx.fillRect(560,0,340,300);
   ctx.fillStyle='rgba(255,255,255,.82)';
   for(let i=0;i<9;i++){const x=((i*173-(s.t*14)%173)+W+180)%(W+180)-90,y=48+(i%4)*42,r=24+(i%3)*9;
    ctx.beginPath();ctx.ellipse(x,y,r*1.7,r*.62,0,0,7);ctx.ellipse(x+r*.8,y+5,r*1.25,r*.52,0,0,7);ctx.fill()}
   ctx.fillStyle='rgba(24,48,74,.72)';
   for(let i=0;i<7;i++){const x=((i*190-(s.t*26)%190)+W+190)%(W+190)-95;ctx.beginPath();ctx.moveTo(x-145,H-55);ctx.lineTo(x,H-205-(i%3)*38);ctx.lineTo(x+150,H-55);ctx.closePath();ctx.fill()}
   ctx.fillStyle='rgba(16,55,62,.82)';
   for(let i=0;i<8;i++){const x=((i*155-(s.t*48)%155)+W+155)%(W+155)-78;ctx.beginPath();ctx.ellipse(x,H-58,112,48+(i%3)*13,0,Math.PI,0);ctx.fill()}
   for(const p of s.pipes){const grad=ctx.createLinearGradient(p.x,0,p.x+74,0);grad.addColorStop(0,'#13764a');grad.addColorStop(.38,'#2fbf78');grad.addColorStop(.72,'#58D6C0');grad.addColorStop(1,'#0f5f3d');ctx.fillStyle=grad;
    ctx.fillRect(p.x,0,74,Math.max(0,p.gap-82));ctx.fillRect(p.x,p.gap+82,74,Math.max(0,H-p.gap-137));
    ctx.fillStyle='#35a866';ctx.strokeStyle='rgba(6,45,29,.55)';ctx.lineWidth=2;
    ctx.fillRect(p.x-6,p.gap-110,86,28);ctx.strokeRect(p.x-6,p.gap-110,86,28);
    ctx.fillRect(p.x-6,p.gap+82,86,28);ctx.strokeRect(p.x-6,p.gap+82,86,28);
    ctx.fillStyle='rgba(255,255,255,.2)';ctx.fillRect(p.x+12,0,9,Math.max(0,p.gap-82));ctx.fillRect(p.x+12,p.gap+82,9,Math.max(0,H-p.gap-137))}
   ctx.fillStyle='#12352f';ctx.fillRect(0,H-55,W,55);ctx.fillStyle='#58D6C0';ctx.fillRect(0,H-55,W,5);
   ctx.fillStyle='rgba(255,255,255,.16)';for(let i=0;i<18;i++){const x=((i*67-(s.t*205)%67)+W+67)%(W+67)-34;ctx.fillRect(x,H-34,34,5)}
   ctx.save();ctx.translate(birdX,s.y);ctx.rotate(Math.max(-.45,Math.min(.8,s.v/650)));
   ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=14;ctx.shadowOffsetY=7;
   ctx.fillStyle='#FFD166';ctx.beginPath();ctx.ellipse(0,0,28,22,0,0,7);ctx.fill();
   ctx.fillStyle='#FFF3C4';ctx.beginPath();ctx.ellipse(5,8,17,11,-.15,0,7);ctx.fill();
   const wing=Math.sin(now/75)*5;ctx.fillStyle='#F4A261';ctx.beginPath();ctx.ellipse(-9,4+wing*.25,18,11,-.55+wing*.018,0,7);ctx.fill();
   ctx.fillStyle='#8875FF';ctx.beginPath();ctx.moveTo(-13,-18);ctx.quadraticCurveTo(-4,-34,8,-25);ctx.quadraticCurveTo(-2,-20,-6,-13);ctx.closePath();ctx.fill();
   ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(11,-7,8.5,0,7);ctx.fill();ctx.fillStyle='#11151E';ctx.beginPath();ctx.arc(14,-7,3.8,0,7);ctx.fill();
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(15.5,-8.5,1.3,0,7);ctx.fill();
   ctx.fillStyle='#E76F51';ctx.beginPath();ctx.moveTo(24,-2);ctx.lineTo(40,3);ctx.lineTo(24,9);ctx.closePath();ctx.fill();ctx.restore();
   raf=requestAnimationFrame(draw)};
  raf=requestAnimationFrame(draw);return()=>cancelAnimationFrame(raf)},[]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.code==='Space'||e.code==='ArrowUp'){e.preventDefault();if(phaseRef.current==='playing')flap();else if(phaseRef.current==='ready'||phaseRef.current==='over')start()}
   if(e.key==='Escape'&&pseudoFsRef.current){setPseudoFs(false);return}if(e.key.toLowerCase()==='p'||e.key==='Escape'){if(phaseRef.current==='playing')setPhase('paused');else if(phaseRef.current==='paused')setPhase('playing')}};
  addEventListener('keydown',key);return()=>removeEventListener('keydown',key)},[]);
 const isFs=pseudoFs||nativeFs;
 useEffect(()=>{pseudoFsRef.current=pseudoFs},[pseudoFs]);
 useEffect(()=>{const onFs=()=>setNativeFs(Boolean(document.fullscreenElement));document.addEventListener('fullscreenchange',onFs);return()=>document.removeEventListener('fullscreenchange',onFs)},[]);
 useEffect(()=>{document.body.classList.toggle('nexora-game-fullscreen',isFs);document.documentElement.classList.toggle('nexora-game-fullscreen',isFs);const id=requestAnimationFrame(()=>dispatchEvent(new Event('resize')));return()=>{cancelAnimationFrame(id);document.body.classList.remove('nexora-game-fullscreen');document.documentElement.classList.remove('nexora-game-fullscreen')}},[isFs]);
 const fullscreen=async()=>{if(nativeFs){try{await document.exitFullscreen()}catch{}return}if(pseudoFs){setPseudoFs(false);return}const el=shellRef.current;if(el&&document.fullscreenEnabled&&typeof el.requestFullscreen==='function'){try{await el.requestFullscreen();return}catch{/* iPhone Safari: pseudo-fullscreen */}}setPseudoFs(true)};
 return <div className={`game-shell${portrait?' portrait':''}${pseudoFs?' pseudo-fullscreen':''}`} ref={shellRef}>
  <canvas ref={ref} width={900} height={540} aria-label="SKYHOP. Toca o pulsa espacio para ascender"
   onPointerDown={e=>{e.preventDefault();if(phase==='playing')flap()}} onTouchStart={e=>e.preventDefault()}/>
  <div className="game-hud"><span>Puntos <b>{score}</b></span><span>Récord <b>{best}</b></span>
  {phase==='playing'&&<button onClick={()=>setPhase('paused')} aria-label="Pausar"><Pause size={18}/> Pausa</button>}<button className="fullscreen-btn" onClick={fullscreen} aria-label={isFs?'Salir de pantalla completa':'Pantalla completa'}>{isFs?<Minimize size={18}/>:<Maximize size={18}/>}</button></div>
  {phase!=='playing'&&<div className="game-overlay">
   {phase==='countdown'?<><h2 className="count">{count}</h2><p>Prepárate…</p></>
   :phase==='paused'?<><h2>Pausa</h2><p>Puntuación {score} · Récord {best}</p><button className="primary" onClick={()=>setPhase('playing')}><Play size={19}/> Seguir jugando</button><button className="ghost-light" onClick={start}><RotateCcw size={18}/> Reiniciar</button></>
   :phase==='over'?<><p className="eyebrow">GAME OVER</p><h2>Fin de la partida</h2><p>Puntuación {score} · Récord {best}</p><button className="primary" onClick={start}><RotateCcw size={19}/> Volver a jugar</button></>
   :<><p className="eyebrow">ARCADE ORIGINAL</p><h2>SKYHOP</h2><p>Espacio, clic o toca la pantalla para ascender entre las tuberías.</p><button className="primary" onClick={start}><Play size={20}/> Jugar</button></>}
  </div>}
 </div>
}
