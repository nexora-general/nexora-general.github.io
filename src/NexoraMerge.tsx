import {useCallback,useEffect,useRef,useState} from 'react';
import {Maximize2,Minimize2} from 'lucide-react';
import type {TouchEvent} from 'react';

type Board=number[];
const spawn=(board:Board):Board=>{const empty=board.map((v,i)=>v===0?i:-1).filter(i=>i>=0);if(!empty.length)return board;const next=[...board];const at=empty[Math.floor(Math.random()*empty.length)];next[at]=Math.random()<.9?2:4;return next};
const start=():Board=>spawn(spawn(Array(16).fill(0)));
function slideLine(line:number[]):{line:number[];points:number}{const values=line.filter(Boolean);let points=0;for(let i=0;i<values.length-1;i++){if(values[i]===values[i+1]){values[i]*=2;points+=values[i];values.splice(i+1,1)}}return{line:[...values,...Array(4-values.length).fill(0)],points}}
function move(board:Board,dir:string){const next=Array(16).fill(0);let points=0;for(let n=0;n<4;n++){let ids:number[]=[];for(let k=0;k<4;k++){const r=dir==='up'?k:dir==='down'?3-k:n;const c=dir==='left'?k:dir==='right'?3-k:n;ids.push(r*4+c)}const result=slideLine(ids.map(i=>board[i]));points+=result.points;ids.forEach((id,j)=>next[id]=result.line[j])}return{board:next,points}}
const same=(a:Board,b:Board)=>a.every((v,i)=>v===b[i]);
export default function NexoraMerge({onBack}:{onBack:()=>void}){
 const [board,setBoard]=useState<Board>(()=>start());const boardRef=useRef(board);const [score,setScore]=useState(0);const scoreRef=useRef(0);const [best,setBest]=useState(()=>{try{return Number(localStorage.getItem('nexora-merge-best'))||0}catch{return 0}});const [over,setOver]=useState(false);const [pseudoFs,setPseudoFs]=useState(false);const [nativeFs,setNativeFs]=useState(false);const shell=useRef<HTMLElement|null>(null);const touch=useRef<{x:number;y:number}|null>(null);
 const reset=useCallback(()=>{const next=start();boardRef.current=next;setBoard(next);scoreRef.current=0;setScore(0);setOver(false)},[]);
 const act=useCallback((dir:string)=>{if(over)return;const result=move(boardRef.current,dir);if(same(boardRef.current,result.board))return;const next=spawn(result.board);boardRef.current=next;setBoard(next);if(result.points){const value=scoreRef.current+result.points;scoreRef.current=value;setScore(value);setBest(b=>Math.max(b,value))}if(!next.some(v=>v===0)&&!['up','down','left','right'].some(d=>!same(next,move(next,d).board)))setOver(true)},[over]);
 useEffect(()=>{try{localStorage.setItem('nexora-merge-best',String(best))}catch{}},[best]);
 useEffect(()=>{const change=()=>setNativeFs(Boolean(document.fullscreenElement));document.addEventListener('fullscreenchange',change);return()=>document.removeEventListener('fullscreenchange',change)},[]);
 const toggleFullscreen=async()=>{if(nativeFs){try{await document.exitFullscreen()}catch{}return}if(pseudoFs){setPseudoFs(false);return}const el=shell.current;if(el&&document.fullscreenEnabled&&el.requestFullscreen){try{await el.requestFullscreen();return}catch{}}setPseudoFs(true)};
 useEffect(()=>{const key=(e:KeyboardEvent)=>{const map:Record<string,string>={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};const dir=map[e.key];if(dir){e.preventDefault();act(dir)}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[act]);
 const startTouch=(e:TouchEvent)=>{const t=e.touches[0];touch.current={x:t.clientX,y:t.clientY}};
 const endTouch=(e:TouchEvent)=>{if(!touch.current)return;const t=e.changedTouches[0],dx=t.clientX-touch.current.x,dy=t.clientY-touch.current.y;touch.current=null;if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;act(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'))};
 return <section ref={shell} className={`merge-game${pseudoFs?' merge-pseudo-fullscreen':''}`} onTouchStart={startTouch} onTouchEnd={endTouch}>
  <header className="merge-head"><div><p className="eyebrow">NEXORA ORIGINAL · OFFLINE</p><h2>NEXORA MERGE</h2><p>Une números iguales y alcanza la ficha más alta. Tu progreso se guarda en este dispositivo.</p></div><div className="merge-scores"><span><small>PUNTOS</small><b>{score}</b></span><span><small>RÉCORD LOCAL</small><b>{best}</b></span></div></header>
  <div className="merge-board" role="grid" aria-label="Tablero de NEXORA Merge">{board.map((v,i)=><div className={`merge-cell ${v?'filled':''} tile-${v||0}`} role="gridcell" key={i}>{v||''}</div>)}
   {over&&<div className="merge-over"><b>FIN DE LA PARTIDA</b><span>Puntuación: {score}</span><button className="primary" onClick={reset}>Volver a jugar</button></div>}</div>
  <div className="merge-controls"><button className="merge-fullscreen" onClick={toggleFullscreen} aria-label={nativeFs||pseudoFs?'Salir de pantalla completa':'Pantalla completa'}>{nativeFs||pseudoFs?<Minimize2 size={17}/>:<Maximize2 size={17}/>} {nativeFs||pseudoFs?'Reducir':'Pantalla completa'}</button><div className="merge-pad"><button onClick={()=>act('up')} aria-label="Arriba">↑</button><div><button onClick={()=>act('left')} aria-label="Izquierda">←</button><button onClick={()=>act('down')} aria-label="Abajo">↓</button><button onClick={()=>act('right')} aria-label="Derecha">→</button></div></div><button onClick={reset}>Reiniciar partida</button><button onClick={onBack}>Volver al catálogo</button></div>
  <p className="merge-help">Controles: flechas del teclado o WASD. En móvil, desliza en la dirección deseada. No necesita conexión a Internet.</p>
 </section>
}
