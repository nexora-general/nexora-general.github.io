import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import type {User} from '@supabase/supabase-js';
import {Bookmark,BookmarkCheck,ChevronRight,Clock3,Compass,Flag,Gamepad2,Home,Info,LayoutGrid,LibraryBig,MonitorSmartphone,MoreHorizontal,Play,Search,ShieldCheck,Trophy,ThumbsUp,UserRound,Wifi,WifiOff,Wrench,X,Zap} from 'lucide-react';
import Skyhop from './Skyhop';
import NexoraMerge from './NexoraMerge';
import {backendConfigured,supabase,supabaseUrl} from './supabase';

type Section='home'|'explore'|'quick'|'library'|'devices'|'updates'|'status'|'about'|'leaderboards'|'game'|'admin'|'account';
type Device='Windows'|'macOS'|'Linux'|'Android'|'iPhone'|'Tablet'|'Chromebook';
type Game={id:string;slug:string;title:string;description:string;genre:string;cover_url:string|null;devices:string[];status:string;version:string;published_at:string;known_issues:string};
type Comment={id:string;game_id:string;user_id:string;body:string;created_at:string;edited_at:string|null;hidden:boolean;profiles?:{nickname:string}|null};
type Release={id:string;game_id:string;version:string;title:string;notes:string;fixes:string;known_issues:string;published_at:string};
type Incident={id:string;game_id:string|null;title:string;status:string;message:string;started_at:string;updated_at:string;resolved_at:string|null};
type IncidentUpdate={id:string;incident_id:string;message:string;created_at:string};
type VoteSummary={likes:number;dislikes:number;mine:number|null};
const APP_VERSION='2.0.1';
const devices:Device[]=['Windows','macOS','Linux','Android','iPhone','Tablet','Chromebook'];
const statuses=['OPERATIONAL','DEGRADED','MAINTENANCE','DEVELOPMENT','RETIRED','OFFLINE'];
type Health='CHECKING'|'OPERATIONAL'|'DEGRADED'|'MAINTENANCE'|'OFFLINE'|'UNAVAILABLE';
type Score={game_id:string;user_id:string;nickname:string;best_score:number;updated_at:string};
const statusLabel=(s:string)=>({OPERATIONAL:'OPERATIVO',DEGRADED:'DEGRADADO',MAINTENANCE:'EN MANTENIMIENTO',DEVELOPMENT:'EN DESARROLLO',RETIRED:'ELIMINADO',OFFLINE:'TEMPORALMENTE NO DISPONIBLE',CHECKING:'COMPROBANDO',UNAVAILABLE:'ESTADO NO DISPONIBLE TEMPORALMENTE',INVESTIGATING:'INVESTIGANDO'} as Record<string,string>)[s]||'Estado no disponible temporalmente';
const hasGameEngine=(g:Game)=>g.slug==='skyhop'||g.slug==='nexora-merge';
const playable=(g:Game)=>hasGameEngine(g)&&['OPERATIONAL','DEGRADED'].includes(g.status);
const launchLabel=(g:Game)=>!hasGameEngine(g)?'Próximamente':playable(g)?'Jugar':statusLabel(g.status);
type PendingScore={game_id:string;slug:string;score:number;user_id:string;queued_at:string};
const PENDING_KEY='nexora-pending-scores';
const OFFLINE_SLUGS=new Set(['skyhop','nexora-merge']);
const mergeGame:Game={id:'nexora-merge-local',slug:'nexora-merge',title:'NEXORA MERGE',description:'Un puzzle arcade offline: combina fichas iguales, crea números mayores y supera tu récord local.',genre:'Puzzle',cover_url:'/assets/nexora/merge-cover.svg',devices:[...devices],status:'OPERATIONAL',version:'1.0.0',published_at:'2026-12-19T00:00:00.000Z',known_issues:'Récord guardado localmente; no incluye ranking global.'};
const fallbackGame:Game={id:'skyhop-local',slug:'skyhop',title:'SKYHOP',description:'Un arcade rápido y original: haz ascender a tu pájaro, atraviesa los huecos entre tuberías y supera tu récord.',genre:'Arcade',cover_url:null,devices:[...devices],status:'OPERATIONAL',version:'1.0.0',published_at:'2026-12-18T00:00:00.000Z',known_issues:''};
const nav:{id:Section;label:string;Icon:any}[]=[
 {id:'home',label:'HOME',Icon:Home},{id:'explore',label:'EXPLORE',Icon:Compass},{id:'quick',label:'QUICK PLAY',Icon:Zap},{id:'library',label:'LIBRARY',Icon:LibraryBig},
{id:'devices',label:'DEVICES',Icon:MonitorSmartphone},{id:'updates',label:'UPDATES',Icon:Wrench},{id:'status',label:'STATUS',Icon:Wifi},{id:'about',label:'ABOUT',Icon:Info}];
const mobilePrimary:Section[]=['home','explore','quick','library'];
function detect():Device{const u=navigator.userAgent;if(/iPhone/i.test(u))return'iPhone';if(/iPad|Tablet/i.test(u)||(/Macintosh/i.test(u)&&navigator.maxTouchPoints>1))return'Tablet';if(/Android/i.test(u))return/Android.*Mobile/i.test(u)?'Android':'Tablet';if(/CrOS/i.test(u))return'Chromebook';if(/Macintosh/i.test(u))return'macOS';if(/Windows/i.test(u))return'Windows';return'Linux'}
const fmt=(d:string)=>{const date=new Date(d);return Number.isNaN(date.getTime())?'Fecha no disponible':new Intl.DateTimeFormat('es-ES',{dateStyle:'medium',timeStyle:'short'}).format(date)};
function readStorage<T>(key:string,fallback:T):T{try{const raw=window.localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw) as T}catch{return fallback}}
function writeStorage(key:string,value:unknown){try{window.localStorage.setItem(key,JSON.stringify(value))}catch{/* El almacenamiento puede estar bloqueado en algunos navegadores. */}}
const asset=(g:Game,kind:'hero'|'cover'|'thumbnail'|'icon')=>g.slug==='skyhop'?`/assets/skyhop/${kind}.webp`:g.slug==='nexora-merge'?'/assets/nexora/merge-cover.svg':(g.cover_url||'/assets/nexora/game-placeholder.svg');
const compatible=(g:Game,d:Device)=>g.devices.includes(d);
const emptyVotes:VoteSummary={likes:0,dislikes:0,mine:null};
type Route={section:Section;slug?:string;category?:string;query?:string};
const slugify=(v:string)=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function parseRoute():Route{const path=window.location.pathname.replace(/\/+$/,'')||'/';const q=new URLSearchParams(window.location.search).get('q')||'';
 const game=path.match(/^\/games\/([^/]+)$/);if(game)return{section:'game',slug:decodeURIComponent(game[1])};
 const play=path.match(/^\/play\/([^/]+)$/);if(play)return{section:'quick',slug:decodeURIComponent(play[1])};
 const cat=path.match(/^\/category\/([^/]+)$/);if(cat)return{section:'explore',category:decodeURIComponent(cat[1])};
 const map:Record<string,Section>={'/':'home','/games':'explore','/search':'explore','/library':'library','/account':'account','/rankings':'leaderboards','/devices':'devices','/updates':'updates','/status':'status','/about':'about','/admin':'admin'};
 return{section:map[path]||'home',query:path==='/search'?q:undefined}}
const sectionPath=(s:Section)=>({'home':'/','explore':'/games','quick':'/games','library':'/library','devices':'/devices','updates':'/updates','status':'/status','about':'/about','leaderboards':'/rankings','game':'/games','admin':'/admin','account':'/account'} as Record<Section,string>)[s];

export default function App(){
 const [section,setSection]=useState<Section>(()=>parseRoute().section);
 const [device,setDevice]=useState<Device>(()=>{const s=readStorage<unknown>('nexora-device',null);return typeof s==='string'&&devices.includes(s as Device)?s as Device:detect()});
 const [query,setQuery]=useState(()=>parseRoute().query||'');const [genre,setGenre]=useState('Todos');const [sort,setSort]=useState<'popular'|'new'|'rating'>('popular');const [deviceFilter,setDeviceFilter]=useState<'mine'|'all'|Device>('mine');
 const [games,setGames]=useState<Game[]>([fallbackGame]);const [selected,setSelected]=useState<Game>(fallbackGame);const [detailTab,setDetailTab]=useState<'overview'|'comments'|'updates'>('overview');
 const [user,setUser]=useState<User|null>(null);const [nickname,setNickname]=useState('');const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [authMsg,setAuthMsg]=useState('');
 const [voteMap,setVoteMap]=useState<Record<string,VoteSummary>>({});const [comments,setComments]=useState<Comment[]>([]);const [comment,setComment]=useState('');const [editing,setEditing]=useState<string|null>(null);const [editBody,setEditBody]=useState('');const [reportFor,setReportFor]=useState<string|null>(null);const [reportReason,setReportReason]=useState('Spam');
 const [releases,setReleases]=useState<Release[]>([]);const [incidents,setIncidents]=useState<Incident[]>([]);const [incidentUpdates,setIncidentUpdates]=useState<IncidentUpdate[]>([]);const [isAdmin,setIsAdmin]=useState(false);
 const [library,setLibrary]=useState<string[]>(()=>{const v=readStorage<unknown>('nexora-library',[]);return Array.isArray(v)?v.filter((x):x is string=>typeof x==='string'):[]});
 const [lastAccess,setLastAccess]=useState<Record<string,string>>(()=>{const v=readStorage<unknown>('nexora-last-access',{});return v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,string>:{} });
 const [now,setNow]=useState(Date.now());const [health,setHealth]=useState<Health>('CHECKING');const [healthAt,setHealthAt]=useState<string|null>(null);const [moreOpen,setMoreOpen]=useState(false);const [scores,setScores]=useState<Score[]>([]);const [rankQuery,setRankQuery]=useState('');const [loading,setLoading]=useState(backendConfigured);const [online,setOnline]=useState(()=>navigator.onLine);const [pendingCount,setPendingCount]=useState(()=>{const v=readStorage<unknown>(PENDING_KEY,[]);return Array.isArray(v)?v.length:0});
 const userRef=useRef<User|null>(null);userRef.current=user;const gamesRef=useRef<Game[]>(games);gamesRef.current=games;
 const catalogGames=useMemo(()=>[...games,mergeGame],[games]);
 const genres=useMemo(()=>['Todos',...Array.from(new Set(catalogGames.map(g=>g.genre)))],[catalogGames]);
 const votes=voteMap[selected.id]||emptyVotes;
 const visible=useMemo(()=>{const df=deviceFilter==='mine'?device:deviceFilter;const list=catalogGames.filter(g=>(df==='all'||compatible(g,df))&&(genre==='Todos'||g.genre===genre)&&(g.title+' '+g.description+' '+g.genre).toLowerCase().includes(query.trim().toLowerCase()));
  return [...list].sort((a,b)=>sort==='new'?+new Date(b.published_at)-+new Date(a.published_at):((voteMap[b.id]?.likes||0)-(voteMap[a.id]?.likes||0)))},[catalogGames,device,deviceFilter,genre,query,sort,voteMap]);
 const navigate=(path:string)=>{if(window.location.pathname+window.location.search!==path)window.history.pushState(null,'',path)};
 const go=(s:Section,path?:string)=>{setSection(s);setMoreOpen(false);navigate(path||sectionPath(s));requestAnimationFrame(()=>window.scrollTo(0,0))};
 useEffect(()=>{const apply=()=>{const r=parseRoute();setSection(r.section);if(r.query!==undefined)setQuery(r.query);
   if(r.category){const g=genres.find(x=>slugify(x)===r.category);if(g)setGenre(g)}
   if(r.slug){const g=[...gamesRef.current,mergeGame].find(x=>x.slug===r.slug);if(g)setSelected(g)}};
  apply();window.addEventListener('popstate',apply);return()=>window.removeEventListener('popstate',apply)},[]);
 useEffect(()=>{window.scrollTo(0,0)},[section]);
 const play=(g:Game)=>{if(g.slug==='nexora-merge'){setSelected(g);setLastAccess(m=>({...m,[g.slug]:new Date().toISOString()}));go('quick','/play/'+g.slug);return}if(!hasGameEngine(g)){setAuthMsg(`${g.title} todavía no tiene un motor de juego integrado. No se iniciará otro juego por error.`);setSelected(g);go('game','/games/'+g.slug);return}if(!playable(g)){setAuthMsg(`${g.title}: ${statusLabel(g.status)}. No se puede iniciar ahora.`);setSelected(g);go('game','/games/'+g.slug);return}setSelected(g);setLastAccess(m=>({...m,[g.slug]:new Date().toISOString()}));go('quick','/play/'+g.slug)};
 const openGame=(g:Game)=>{setSelected(g);setDetailTab('overview');go('game','/games/'+g.slug)};
 useEffect(()=>{writeStorage('nexora-device',device)},[device]);
 useEffect(()=>{writeStorage('nexora-library',library)},[library]);
 useEffect(()=>{writeStorage('nexora-last-access',lastAccess)},[lastAccess]);
 useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id)},[]);
 const checkHealth=useCallback(async()=>{setHealth('CHECKING');if(!supabase){setHealth('UNAVAILABLE');setHealthAt(new Date().toISOString());return}let timer:ReturnType<typeof setTimeout>|undefined;try{const timeout=new Promise<never>((_,rej)=>{timer=setTimeout(()=>rej(new Error('timeout')),6000)});const [g,l]=await Promise.race([Promise.all([supabase.from('games').select('id').limit(1),supabase.from('game_leaderboard').select('game_id').limit(1)]),timeout]);setHealth(!g.error&&!l.error?'OPERATIONAL':(!g.error||!l.error?'DEGRADED':'OFFLINE'))}catch{setHealth('OFFLINE')}finally{if(timer)clearTimeout(timer);setHealthAt(new Date().toISOString())}},[]);
 useEffect(()=>{checkHealth()},[checkHealth]);
 const load=useCallback(async()=>{if(!supabase){setLoading(false);return}try{
  const [gs,rs,is,ius,vs,sc]=await Promise.all([
   supabase.from('games').select('*').order('published_at',{ascending:false}),
   supabase.from('game_releases').select('*').order('published_at',{ascending:false}),
   supabase.from('incidents').select('*').order('started_at',{ascending:false}),
   supabase.from('incident_updates').select('*').order('created_at',{ascending:false}),
   supabase.from('game_votes').select('game_id,user_id,value'),supabase.from('game_leaderboard').select('*').order('best_score',{ascending:false})]);
  if(gs.data?.length){const list=gs.data as Game[];setGames(list);setSelected(prev=>list.find(g=>g.id===prev.id)||list.find(g=>g.slug===prev.slug)||list[0])}
  if(rs.data)setReleases(rs.data as Release[]);if(is.data)setIncidents(is.data as Incident[]);if(ius.data)setIncidentUpdates(ius.data as IncidentUpdate[]);
  if(vs.data){const map:Record<string,VoteSummary>={};for(const v of vs.data){map[v.game_id]??={...emptyVotes};if(v.value===1)map[v.game_id].likes++;else map[v.game_id].dislikes++;if(v.user_id===userRef.current?.id)map[v.game_id].mine=v.value}setVoteMap(map)}
  if(sc.data)setScores(sc.data as Score[]);
 }catch(error){setAuthMsg(error instanceof Error?`No se pudieron cargar algunos datos: ${error.message}`:'No se pudieron cargar algunos datos.')}finally{setLoading(false)}},[]);
 useEffect(()=>{let cancelled=false;fetch('/catalog.json').then(r=>r.ok?r.json():null).then(data=>{if(cancelled||!data||!Array.isArray(data.games))return;const rows=(data.games as any[]).filter(g=>g&&g.slug&&g.slug!=='nexora-merge').map(g=>({id:g.slug==='skyhop'?'skyhop-local':`${g.slug}-static`,slug:g.slug,title:g.title||g.slug,description:g.description||'',genre:g.genre||'Juego',cover_url:g.cover_url||null,devices:Array.isArray(g.devices)&&g.devices.length?g.devices:[...devices],status:g.status||'OPERATIONAL',version:g.version||'1.0.0',published_at:g.published_at||'2026-12-18T00:00:00.000Z',known_issues:g.known_issues||''} as Game));if(!rows.length)return;setGames(prev=>{const bySlug=new Map(prev.map(g=>[g.slug,g]));for(const g of rows)if(!bySlug.has(g.slug)||bySlug.get(g.slug)?.id.endsWith('-local'))bySlug.set(g.slug,g);return [...bySlug.values()]});setSelected(prev=>rows.find(g=>g.slug===prev.slug&&prev.id.endsWith('-local'))||prev)}).catch(()=>{/* catálogo estático no disponible: se conserva el fallback local honesto */});return()=>{cancelled=true}},[]);
 const loadComments=useCallback(async(gameId:string)=>{if(!supabase||gameId.endsWith('-local')){setComments([]);return}try{const {data,error}=await supabase.from('game_comments').select('*,profiles(nickname)').eq('game_id',gameId).order('created_at',{ascending:false});if(error)setAuthMsg(error.message);else if(data)setComments(data as Comment[])}catch(error){setAuthMsg(error instanceof Error?error.message:'No se pudieron cargar los comentarios.')}},[]);
 useEffect(()=>{load();if(!supabase)return;supabase.auth.getUser().then(({data})=>setUser(data.user));
  const {data}=supabase.auth.onAuthStateChange((_e,s)=>setUser(s?.user||null));return()=>data.subscription.unsubscribe()},[load]);
 useEffect(()=>{load()},[user?.id,load]);
 useEffect(()=>{loadComments(selected.id)},[selected.id,loadComments]);
 useEffect(()=>{if(!supabase)return;const ch=supabase.channel('nexora-live')
  .on('postgres_changes',{event:'*',schema:'public',table:'game_votes'},()=>load())
  .on('postgres_changes',{event:'*',schema:'public',table:'game_comments'},()=>loadComments(selected.id))
  .on('postgres_changes',{event:'*',schema:'public',table:'games'},()=>load())
  .on('postgres_changes',{event:'*',schema:'public',table:'game_releases'},()=>load())
  .on('postgres_changes',{event:'*',schema:'public',table:'incidents'},()=>load())
  .on('postgres_changes',{event:'*',schema:'public',table:'incident_updates'},()=>load()).on('postgres_changes',{event:'*',schema:'public',table:'game_scores'},()=>load()).subscribe();
  return()=>{supabase?.removeChannel(ch)}},[selected.id,load,loadComments]);
 useEffect(()=>{if(!supabase||!user){setIsAdmin(false);return}
  supabase.from('admin_roles').select('user_id').eq('user_id',user.id).maybeSingle().then(({data})=>setIsAdmin(Boolean(data)));
  supabase.from('profiles').select('nickname').eq('id',user.id).maybeSingle().then(({data})=>data&&setNickname(data.nickname))},[user]);
 const signIn=async(signup=false)=>{if(!supabase){setAuthMsg('La autenticación no está conectada.');return}setAuthMsg('');const cleanEmail=email.trim().toLowerCase();const cleanNickname=(nickname.trim()||cleanEmail.split('@')[0]).slice(0,30);if(!cleanEmail||!password){setAuthMsg('Escribe tu correo y contraseña.');return}if(signup&&cleanNickname.length<2){setAuthMsg('El apodo debe tener al menos 2 caracteres.');return}try{const result=signup?await supabase.auth.signUp({email:cleanEmail,password,options:{data:{nickname:cleanNickname}}}):await supabase.auth.signInWithPassword({email:cleanEmail,password});setAuthMsg(result.error?result.error.message:signup?'Cuenta creada. Revisa tu correo si se pide confirmación.':'Sesión iniciada.');if(!result.error&&!signup)go('home')}catch(error){setAuthMsg(error instanceof Error?error.message:'No se pudo completar la autenticación.')}};
 const vote=async(g:Game,value:number)=>{if(!supabase||!user||g.id==='skyhop-local'){if(!user)go('account');return}try{const mine=voteMap[g.id]?.mine;const result=mine===value?await supabase.from('game_votes').delete().eq('game_id',g.id).eq('user_id',user.id):await supabase.from('game_votes').upsert({game_id:g.id,user_id:user.id,value});if(result.error)setAuthMsg(result.error.message);else setAuthMsg(mine===value?'Voto retirado.':'Voto guardado.');await load()}catch(error){setAuthMsg(error instanceof Error?error.message:'No se pudo guardar el voto.')}};
 const queueScore=useCallback((score:number)=>{const u=userRef.current;if(!u||score<=0)return;const item:PendingScore={game_id:selected.id,slug:selected.slug,score,user_id:u.id,queued_at:new Date().toISOString()};const cur=readStorage<unknown>(PENDING_KEY,[]);const list=Array.isArray(cur)?cur as PendingScore[]:[];list.push(item);writeStorage(PENDING_KEY,list);setPendingCount(list.length);setAuthMsg('Sin conexión: puntuación guardada en este dispositivo. Se sincronizará al volver internet.')},[selected.id,selected.slug]);
 const syncPending=useCallback(async()=>{if(!supabase||!navigator.onLine||!userRef.current)return;const cur=readStorage<unknown>(PENDING_KEY,[]);if(!Array.isArray(cur)||!cur.length)return;const mine=(cur as PendingScore[]).filter(x=>x.user_id===userRef.current?.id);const rest=(cur as PendingScore[]).filter(x=>x.user_id!==userRef.current?.id);const failed:PendingScore[]=[];let sent=0;
  for(const item of mine){const gid=item.game_id!=='skyhop-local'?item.game_id:gamesRef.current.find(g=>g.slug===item.slug)?.id;if(!gid||gid==='skyhop-local'){failed.push(item);continue}try{const {error}=await supabase.rpc('submit_game_score',{p_game_id:gid,p_score:item.score});if(error)failed.push(item);else sent++}catch{failed.push(item)}}
  const left=[...rest,...failed];writeStorage(PENDING_KEY,left);setPendingCount(left.length);if(sent){setAuthMsg(sent===1?'Puntuación offline sincronizada.':`${sent} puntuaciones offline sincronizadas.`);await load()}},[load]);
 useEffect(()=>{const on=()=>{setOnline(true);syncPending()};const off=()=>setOnline(false);window.addEventListener('online',on);window.addEventListener('offline',off);if(navigator.onLine)syncPending();return()=>{window.removeEventListener('online',on);window.removeEventListener('offline',off)}},[syncPending,user?.id]);
 const submitScore=useCallback(async(score:number)=>{if(!userRef.current||score<=0)return;if(!navigator.onLine){queueScore(score);return}if(!supabase||selected.id==='skyhop-local'){queueScore(score);return}try{const {error}=await supabase.rpc('submit_game_score',{p_game_id:selected.id,p_score:score});if(error){queueScore(score)}else await load()}catch{queueScore(score)}},[selected.id,load,queueScore]);
 const publish=async()=>{if(!supabase||!user||!comment.trim())return;try{const {error}=await supabase.from('game_comments').insert({game_id:selected.id,user_id:user.id,body:comment.trim()});if(error)setAuthMsg(error.message);else{setComment('');setAuthMsg('Comentario publicado.');await loadComments(selected.id)}}catch(error){setAuthMsg(error instanceof Error?error.message:'No se pudo publicar el comentario.')}};
 const saveEdit=async(id:string)=>{if(!supabase||!editBody.trim())return;try{const {error}=await supabase.from('game_comments').update({body:editBody.trim()}).eq('id',id);if(error)setAuthMsg(error.message);else{setEditing(null);setAuthMsg('Comentario actualizado.')}await loadComments(selected.id)}catch(error){setAuthMsg(error instanceof Error?error.message:'No se pudo editar el comentario.')}};
 const removeComment=async(id:string)=>{if(!supabase||!confirm('¿Eliminar este comentario?'))return;const {error}=await supabase.from('game_comments').delete().eq('id',id);if(error)setAuthMsg(error.message);else setAuthMsg('Comentario eliminado.');loadComments(selected.id)};
 const report=async(id:string)=>{if(!supabase||!user)return;try{const {error}=await supabase.from('comment_reports').insert({comment_id:id,reporter_id:user.id,reason:reportReason});setAuthMsg(error?error.message:'Denuncia enviada. Gracias.');if(!error)setReportFor(null)}catch(error){setAuthMsg(error instanceof Error?error.message:'No se pudo enviar la denuncia.')}};
 const toggleLibrary=(g:Game)=>setLibrary(l=>l.includes(g.slug)?l.filter(x=>x!==g.slug):[...l,g.slug]);
 const gameScores=scores.filter(x=>x.game_id===selected.id);
 const voteButtons=(g:Game,large=false)=>{const v=voteMap[g.id]||emptyVotes;return <div className={large?'vote-row large':'vote-row'} aria-label={`Valoración de ${g.title}`}>
  <button className={v.mine===1?'vote active-like':'vote'} disabled={!backendConfigured} onClick={()=>vote(g,1)} aria-pressed={v.mine===1} aria-label="Me gusta"><ThumbsUp size={large?22:18}/><span>{backendConfigured?v.likes:'—'}</span></button>
</div>};
 const statusBadge=(s:string)=><span className={`status status-${s.toLowerCase()}`}><span className="status-dot"/>{statusLabel(s)}</span>;
 const gameCard=(g:Game)=><article className="game-card" key={g.id}>
  <button className="card-cover" onClick={()=>openGame(g)} aria-label={`Abrir ficha de ${g.title}`}><img src={asset(g,'thumbnail')} alt={`Portada de ${g.title}`} loading="lazy" width="800" height="450"/><span className="cover-shade"/><span className="cover-status">{statusBadge(g.status)}</span></button>
  <div className="card-body"><div className="card-title"><div><h3>{g.title}</h3><p className="meta">{g.genre} · v{g.version}{OFFLINE_SLUGS.has(g.slug)?' · OFFLINE':''}</p></div><div className="card-badges">{OFFLINE_SLUGS.has(g.slug)&&<span className="offline-pill">OFFLINE</span>}{g.slug==='nexora-merge'?null:voteButtons(g)}</div></div>
  <p className="description">{g.description}</p><p className="compat">{compatible(g,device)?`Compatible con ${device}`:`No declarado para ${device}`} · {g.devices.join(', ')}</p>
  <div className="card-actions"><button className="primary" disabled={!playable(g)} onClick={()=>play(g)}><Play size={18}/> {launchLabel(g)}</button><button onClick={()=>openGame(g)}>Ficha</button>
  <button className="icon-button" onClick={()=>toggleLibrary(g)} aria-label={library.includes(g.slug)?'Quitar de Library':'Guardar en Library'}>{library.includes(g.slug)?<BookmarkCheck size={20}/>:<Bookmark size={20}/>}</button></div></div></article>;
 const authPanel=<section className="panel auth-panel"><h2>{user?'Tu cuenta':'Cuenta NEXORA'}</h2>
  {!backendConfigured?<p>Autenticación preparada, pendiente de conectar la clave pública de Supabase.</p>:user?<><p>Sesión iniciada como <b>{nickname||'jugador'}</b>{isAdmin?' · Administrador':''}.</p><button onClick={()=>supabase?.auth.signOut()}>Cerrar sesión</button></>:
  <><label>Apodo público<input autoComplete="nickname" enterKeyHint="next" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Tu apodo" value={nickname} onChange={e=>setNickname(e.target.value)} maxLength={30}/></label>
  <label>Correo<input autoComplete="email" enterKeyHint="next" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="tu@correo.com" type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
  <label>Contraseña<input autoComplete="current-password" enterKeyHint="go" placeholder="Contraseña" type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
  <div className="row"><button className="primary" onClick={()=>signIn(false)}>Iniciar sesión</button><button onClick={()=>signIn(true)}>Crear cuenta</button></div></>}
  {!user&&<p>Como invitado puedes explorar y jugar. Con cuenta puedes votar y guardar puntuaciones en rankings.</p>}{isAdmin&&<button onClick={()=>go('admin')}>Abrir NEXORA ADMIN</button>}{authMsg&&<p className="form-msg" role="status">{authMsg}</p>}</section>;
 const commentsBlock=<section className="panel comments-panel"><div className="section-head"><h2>Comentarios y reseñas</h2><span>{comments.length}</span></div>
  {user?<div className="comment-form"><div className="avatar">{(nickname||'J').slice(0,1).toUpperCase()}</div><div><textarea enterKeyHint="send" autoCapitalize="sentences" value={comment} onChange={e=>setComment(e.target.value)} maxLength={1000} placeholder="Escribe tu reseña con tu apodo público…" aria-label="Nuevo comentario"/><div className="row between"><small>{comment.length}/1000 · Edición disponible 5 minutos</small><button className="primary" disabled={!backendConfigured||!comment.trim()} onClick={publish}>Publicar</button></div></div></div>
  :<div className="login-callout"><p>Inicia sesión para comentar y votar. Jugar no requiere cuenta.</p><button className="primary" onClick={()=>go('account')}>Acceder</button></div>}
  {authMsg&&<p className="form-msg">{authMsg}</p>}
  <div className="comment-list">{comments.map(c=>{const nick=c.profiles?.nickname||'Jugador';const left=Math.max(0,300-Math.floor((now-new Date(c.created_at).getTime())/1000));const mine=user?.id===c.user_id;
   return <article className="comment" key={c.id}><div className="avatar">{nick.slice(0,1).toUpperCase()}</div><div className="comment-main">
   <div className="comment-head"><b>{nick}</b><time>{fmt(c.created_at)}</time>{c.edited_at&&<span className="edited">editado</span>}{c.hidden&&<span className="edited">oculto por moderación</span>}</div>
   {editing===c.id?<><textarea enterKeyHint="done" value={editBody} onChange={e=>setEditBody(e.target.value)} maxLength={1000}/><div className="row"><button className="primary" onClick={()=>saveEdit(c.id)}>Guardar</button><button onClick={()=>setEditing(null)}>Cancelar</button></div></>
   :<p>{c.hidden&&!mine&&!isAdmin?'Comentario ocultado por moderación.':c.body}</p>}
   <div className="comment-actions">{mine&&left>0&&<button onClick={()=>{setEditing(c.id);setEditBody(c.body)}}>Editar · {Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</button>}
   {mine&&<button onClick={()=>removeComment(c.id)}>Eliminar</button>}
   {user&&!mine&&<button onClick={()=>setReportFor(reportFor===c.id?null:c.id)}><Flag size={15}/> Denunciar</button>}</div>
   {reportFor===c.id&&<div className="report-box"><label>Motivo<select value={reportReason} onChange={e=>setReportReason(e.target.value)}>{['Spam','Insultos','Acoso','Contenido inapropiado','Publicidad'].map(r=><option key={r}>{r}</option>)}</select></label><button className="primary" onClick={()=>report(c.id)}>Enviar denuncia</button></div>}
   </div></article>})}</div>
  {backendConfigured&&!comments.length&&<p className="empty">Aún no hay comentarios. Sé la primera persona en reseñar {selected.title}.</p>}</section>;
 const releasesFor=(g:Game)=>releases.filter(r=>r.game_id===g.id);
 const releaseCard=(r:Release)=>{const g=games.find(x=>x.id===r.game_id);return <article className="release" key={r.id}><div className="release-mark">v{r.version}</div><div><p className="meta">{g?.title||'NEXORA'} · {fmt(r.published_at)}</p><h3>{r.title}</h3>
  {r.notes&&<p><b>Novedades.</b> {r.notes}</p>}{r.fixes&&<p><b>Correcciones.</b> {r.fixes}</p>}<p><b>Problemas conocidos.</b> {r.known_issues||'Ninguno'}</p></div></article>};

 return <div className="app">
  <header className="topbar"><button className="logo" onClick={()=>go('home')} aria-label="NEXORA Home"><span className="logo-mark">N</span><span>NEX<b>ORA</b></span></button>
   <nav className="desktop-nav" aria-label="Navegación principal">{nav.map(({id,label})=><button key={id} className={section===id||(id==='explore'&&section==='game')?'active':''} onClick={()=>go(id)}>{label}</button>)}
   {isAdmin&&<button className={section==='admin'?'active admin-link':''} onClick={()=>go('admin')}>ADMIN</button>}</nav>
   <div className="top-actions"><label className="search-box"><Search size={18}/><input type="search" inputMode="search" enterKeyHint="search" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Buscar juegos" value={query} onChange={e=>{setQuery(e.target.value);setSection('explore');navigate('/search'+(e.target.value?'?q='+encodeURIComponent(e.target.value):''))}} aria-label="Buscar juegos"/></label>
   <label className="device-select"><MonitorSmartphone size={18}/><select value={device} onChange={e=>setDevice(e.target.value as Device)} aria-label="Dispositivo">{devices.map(d=><option key={d}>{d}</option>)}</select></label>
   <button className="status-mini" onClick={()=>go('status')} aria-label={`Estado ${statusLabel(health)}`}>{statusBadge(health)}</button>
   <button className="account-button" onClick={()=>go('account')}><UserRound size={19}/><span>{user?(nickname||'Cuenta'):'Acceder'}</span></button></div></header>

  <main>
   {!online&&<div className="notice offline-notice" role="status"><WifiOff size={20}/><p><b>Sin conexión.</b>{pendingCount?` ${pendingCount} puntuación(es) esperando sincronización.`:''}</p></div>}
   {!backendConfigured&&<div className="notice"><ShieldCheck size={20}/><p><b>Backend pendiente de conexión pública.</b> Los juegos offline pueden funcionar sin conexión; las funciones sociales requieren el backend.</p></div>}
   {loading&&<p className="loading">Cargando catálogo…</p>}

   {section==='home'&&<>
    <section className="welcome home-welcome"><div><p className="eyebrow">NEXORA · PLAY MORE</p><h1>Juegos nuevos. Sin complicaciones.</h1><p>Descubre experiencias independientes, juega desde tu navegador y guarda tus récords.</p></div>
     <div className="welcome-stats"><span><b>{games.filter(g=>g.slug!=='skyhop').length+1}</b> juegos visibles</span><span><b>{device}</b> detectado</span><span>{statusBadge(health)}</span></div></section>
    <section className="content-section"><div className="section-head"><div><p className="eyebrow">CATEGORÍAS</p><h2>Explora por género</h2></div></div>
     <div className="category-row">{genres.filter(g=>g!=='Todos').map(g=><button key={g} onClick={()=>{setGenre(g);go('explore','/category/'+slugify(g))}}>{g}</button>)}</div></section>
    {Object.keys(lastAccess).length>0&&<section className="content-section"><div className="section-head"><div><p className="eyebrow">TU HISTORIAL LOCAL</p><h2>Continuar jugando</h2></div></div>
     <div className="games-grid">{catalogGames.filter(g=>lastAccess[g.slug]).sort((a,b)=>+new Date(lastAccess[b.slug])- +new Date(lastAccess[a.slug])).map(gameCard)}</div></section>}
    <section className="content-section"><div className="section-head"><div><p className="eyebrow">CATÁLOGO</p><h2>Juegos disponibles</h2></div><button className="text-button" onClick={()=>go('explore')}>Ver catálogo <ChevronRight size={17}/></button></div>
     <div className="games-grid">{catalogGames.map(gameCard)}</div></section>
    <section className="content-section"><div className="section-head"><div><p className="eyebrow">RECIENTEMENTE ACTUALIZADOS</p><h2>Últimas novedades</h2></div><button className="text-button" onClick={()=>go('updates')}>Ver historial <ChevronRight size={17}/></button></div>
     {(()=>{const cutoff=Date.now()-30*24*60*60*1000;const recent=releases.filter(r=>new Date(r.published_at).getTime()>=cutoff&&games.some(g=>g.id===r.game_id&&g.slug!=='skyhop')).sort((a,b)=>+new Date(b.published_at)-+new Date(a.published_at)).slice(0,3);return recent.length?<div className="recent-updates">{recent.map(releaseCard)}</div>:<div className="recent-empty"><Clock3 size={20}/><span>No hay actualizaciones recientes publicadas. Aquí solo aparecerán novedades de los últimos 30 días.</span></div>})()}
    </section>
    <section className="home-activity">     <article className="panel activity-card"><p className="eyebrow">PLATAFORMA</p><h2>Estado del servicio</h2><p>El catálogo y los juegos offline pueden abrirse sin conexión cuando sus archivos estén almacenados. Las cuentas, récords y funciones sociales necesitan Internet.</p>
     <div className="row"><span>Backend {statusBadge(health)}</span><button onClick={()=>go('status')}>Centro de estado</button></div></article></section>
   </>}

   {section==='explore'&&<><div className="page-head"><p className="eyebrow">EXPLORE</p><h1>Descubre juegos</h1><p>Busca y filtra por dispositivo, género y valoración real de la comunidad.</p></div>
    <div className="filters"><label className="search-box wide"><Search size={18}/><input type="search" inputMode="search" enterKeyHint="search" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Buscar por nombre o descripción" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <label>Género<select value={genre} onChange={e=>setGenre(e.target.value)}>{genres.map(g=><option key={g}>{g}</option>)}</select></label>
    <label>Dispositivo<select value={deviceFilter} onChange={e=>setDeviceFilter(e.target.value as any)}><option value="mine">Mi dispositivo ({device})</option><option value="all">Todos</option>{devices.map(d=><option key={d} value={d}>{d}</option>)}</select></label>
    <label>Ordenar<select value={sort} onChange={e=>setSort(e.target.value as any)}><option value="popular">Popularidad</option><option value="new">Novedades</option><option value="rating">Valoraciones</option></select></label></div>
    <div className="games-grid">{visible.map(gameCard)}</div>{!visible.length&&<div className="empty-panel"><LayoutGrid size={28}/><p>No hay juegos con esos filtros. Prueba otro dispositivo o limpia la búsqueda.</p><button onClick={()=>{setQuery('');setGenre('Todos');setDeviceFilter('all')}}>Limpiar filtros</button></div>}</>}

   {section==='quick'&&selected.slug==='nexora-merge'&&<><div className="page-head compact"><p className="eyebrow">QUICK PLAY · OFFLINE</p><h1>NEXORA MERGE</h1><p>Un puzzle que puedes jugar sin conexión.</p></div><NexoraMerge onBack={()=>go('explore')}/></>}

   {section==='quick'&&selected.slug==='skyhop'&&<><div className="page-head compact"><p className="eyebrow">QUICK PLAY</p><h1>{selected.title}</h1><p>Espacio o clic en ordenador. Toca la pantalla en móvil. Pulsa P o el botón para pausar.</p></div>
    <div className="quick-layout"><Skyhop onGameOver={submitScore}/><aside className="panel quick-info"><img src={asset(selected,'icon')} alt={`Icono de ${selected.title}`} width="512" height="512"/><h2>{selected.title}</h2><p>{selected.description}</p>
    <dl><div><dt>Género</dt><dd>{selected.genre}</dd></div><div><dt>Versión</dt><dd>v{selected.version}</dd></div><div><dt>Estado</dt><dd>{statusLabel(selected.status)}</dd></div><div><dt>Dispositivos</dt><dd>{selected.devices.join(', ')}</dd></div></dl>
    {voteButtons(selected,true)}<div className="row"><button onClick={()=>openGame(selected)}>Ficha completa</button><button onClick={()=>toggleLibrary(selected)}>{library.includes(selected.slug)?'Quitar de Library':'Guardar'}</button></div></aside></div></>}

   {section==='quick'&&selected.slug!=='skyhop'&&selected.slug!=='nexora-merge'&&<div className="empty-panel"><Gamepad2 size={30}/><p>Este juego todavía no está integrado en Quick Play.</p><button onClick={()=>go('game')}>Ver ficha</button></div>}

   {section==='library'&&<><div className="page-head"><p className="eyebrow">LIBRARY</p><h1>Tu biblioteca</h1><p>Juegos guardados en este navegador, con acceso rápido y último acceso.</p></div>
    <div className="games-grid">{catalogGames.filter(g=>library.includes(g.slug)).map(g=><div key={g.id}>{gameCard(g)}<p className="last-access"><Clock3 size={15}/> {lastAccess[g.slug]?`Último acceso: ${fmt(lastAccess[g.slug])}`:'Aún no jugado desde Library'}</p></div>)}</div>
    {!library.length&&<div className="empty-panel"><LibraryBig size={30}/><p>Tu biblioteca está vacía.</p><button className="primary" onClick={()=>go('explore')}>Explorar juegos</button></div>}</>}

   {section==='leaderboards'&&<><div className="page-head"><p className="eyebrow">LEADERBOARDS</p><h1>Clasificación por juego</h1><p>Récords reales de cada juego guardados en Supabase. Sin cuenta puedes consultarlos; para puntuar necesitas iniciar sesión.</p></div>
    <div className="filters ranking-filters"><label>Buscar jugador<span className="search-box wide"><Search size={18}/><input type="search" inputMode="search" enterKeyHint="search" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Apodo" value={rankQuery} onChange={e=>setRankQuery(e.target.value)}/></span></label>
    <label>Juego<select value={selected.id} onChange={e=>{const g=games.find(x=>x.id===e.target.value);if(g)setSelected(g)}}>{games.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label></div>
    <section className="panel ranking-panel">{(()=>{const rows=gameScores.map(x=>({user_id:x.user_id,nickname:x.nickname,value:x.best_score,unit:'pts',updated_at:x.updated_at,extra:''}));
     let currentPos=1;const ranked=rows.map((x,i)=>{if(i>0&&x.value!==rows[i-1].value)currentPos=i+1;return {...x,pos:currentPos}});const mine=user?ranked.findIndex(x=>x.user_id===user.id):-1;const shown=ranked.filter(x=>x.nickname.toLowerCase().includes(rankQuery.trim().toLowerCase()));
     return <>{user&&<p className="my-rank">{mine>=0?`Tu posición: #${ranked[mine].pos} · ${ranked[mine].value} ${ranked[mine].unit}`:'Aún no tienes puntuación en este ranking.'}</p>}
     {shown.length?<ol className="ranking-list">{shown.map(x=><li key={x.user_id} className={user?.id===x.user_id?'me':''}><b className="rank-pos">{x.pos}</b><span className="avatar small">{x.nickname.slice(0,1).toUpperCase()}</span><span className="rank-name"><b>{x.nickname}</b><small>{x.extra?x.extra+' · ':''}Actualizado {fmt(x.updated_at)}</small></span><strong>{x.value} {x.unit}</strong></li>)}</ol>
     :<p className="empty">{rows.length?'Ningún jugador coincide con la búsqueda.':'Todavía no hay puntuaciones reales en este ranking.'}</p>}</>})()}</section></>}

   {section==='devices'&&<><div className="page-head"><p className="eyebrow">DEVICES</p><h1>Juega en tu dispositivo</h1><p>Detectamos <b>{detect()}</b>. Tu preferencia actual es <b>{device}</b> y se guarda en este navegador. La compatibilidad usa los metadatos de cada juego.</p></div>
    <div className="device-grid">{devices.map(d=>{const count=catalogGames.filter(g=>compatible(g,d)).length;return <button key={d} className={device===d?'device-card active':'device-card'} onClick={()=>setDevice(d)} aria-pressed={device===d}>
     <MonitorSmartphone size={28}/><b>{d}</b><span>{count} juego{count===1?'':'s'} compatible{count===1?'':'s'}</span>{device===d&&<em>Seleccionado</em>}</button>})}</div>
    <section className="content-section"><h2>Compatibles con {device}</h2><div className="games-grid">{catalogGames.filter(g=>compatible(g,device)).map(gameCard)}</div></section></>}

   {section==='updates'&&<><div className="page-head"><p className="eyebrow">UPDATES</p><h1>Actualizaciones</h1><p>Historial cronológico publicado desde Supabase.</p><p className="platform-version">Versión actual de la plataforma <b>V{APP_VERSION}</b></p></div>
    <article className="release platform-release"><div className="release-mark">V{APP_VERSION}</div><div><p className="meta">NEXORA · ACTUALIZACIÓN DE PLATAFORMA</p><h3>Estabilidad, compatibilidad y experiencia de juego</h3><p><b>Interfaz:</b> ajustes de diseño adaptable para pantallas estrechas y orientación horizontal.</p><p><b>Experiencia:</b> ajustes en el contenedor de juego y consistencia del versionado.</p><p><b>Compatibilidad:</b> se conservan el modo offline, la cola de puntuaciones y la caché del Service Worker.</p></div></article>
    {releases.length?releases.map(releaseCard):<p className="empty">No hay otras publicaciones del backend. Las novedades de juegos solo aparecen cuando existe una publicación real.</p>}</>}

   {section==='status'&&<><div className="page-head"><p className="eyebrow">NEXORA STATUS</p><h1>Centro de estado</h1><p>Última comprobación del backend: {healthAt?fmt(healthAt):'sin comprobación válida'}.</p></div>
    <div className="status-grid"><article className="panel"><Wifi/><h2>Backend Supabase</h2>{statusBadge(health)}<p>Comprobación real de base de datos y récords. No equivale al estado interno de un juego.</p><button onClick={checkHealth}>Comprobar ahora</button></article>
    <article className="panel"><Gamepad2/><h2>Alojamiento web</h2>{statusBadge('OPERATIONAL')}<p>Esta página ha cargado desde GitHub Pages en tu navegador.</p></article>
    {games.map(g=><article className="panel" key={g.id}><img className="status-icon" src={asset(g,'icon')} alt=""/><h2>{g.title}</h2>{statusBadge(g.status)}{!hasGameEngine(g)&&<p className="engine-notice">Motor de juego aún no integrado.</p>}<p>{g.known_issues||'Sin problemas conocidos publicados.'}</p><small>Versión v{g.version} · Publicado {fmt(g.published_at)}</small></article>)}</div>
    <section className="content-section"><h2>Incidencias e historial</h2>{incidents.length?incidents.map(i=>{const g=games.find(x=>x.id===i.game_id);return <article className="release" key={i.id}><div className="release-mark">{i.status}</div><div>
     <p className="meta">{g?.title||'Plataforma'} · Inicio {fmt(i.started_at)} · Actualizado {fmt(i.updated_at)}{i.resolved_at?` · Resuelto ${fmt(i.resolved_at)}`:''}</p><h3>{i.title}</h3><p>{i.message}</p>
     {incidentUpdates.filter(u=>u.incident_id===i.id).map(u=><p className="incident-update" key={u.id}><time>{fmt(u.created_at)}</time> {u.message}</p>)}</div></article>}):<p className="empty">No hay incidencias publicadas.</p>}</section></>}

   {section==='about'&&<><div className="page-head"><p className="eyebrow">ABOUT</p><h1>Sobre NEXORA</h1><p>Información pública de la plataforma.</p></div>
    <div className="about-grid"><article className="panel"><h2>Qué es NEXORA</h2><p>NEXORA es una plataforma independiente de videojuegos web: descubrir, jugar al instante, dar me gusta y guardar récords por juego sin instalar nada.</p><p>Objetivo: un launcher rápido y multiplataforma con identidad propia y catálogo original en crecimiento.</p></article>
    <article className="panel"><h2>Proyecto</h2><dl><div><dt>Versión</dt><dd>NEXORA V{APP_VERSION}</dd></div><div><dt>Catálogo actual</dt><dd>{catalogGames.filter(g=>g.slug!=='skyhop').map(g=>g.title).join(', ')}</dd></div><div><dt>Tecnología</dt><dd>React · TypeScript · Vite · Supabase · GitHub Pages</dd></div><div><dt>Privacidad</dt><dd>Apodos públicos, correos nunca visibles, sin mensajes privados</dd></div><div><dt>Identidad</dt><dd>Plataforma independiente · Catálogo de juegos originales</dd></div></dl>
    <div className="row"><button onClick={()=>go('status')}>Estado de la plataforma</button><button onClick={()=>go('updates')}>Actualizaciones</button></div></article></div></>}

   {section==='account'&&<><div className="page-head"><p className="eyebrow">CUENTA</p><h1>Tu cuenta</h1><p>Una cuenta permite votar y guardar récords con tu apodo público.</p></div>{authPanel}</>}

   {section==='game'&&<><button className="text-button back" onClick={()=>go('explore')}>← Volver a Explore</button>
    <section className="detail-hero"><img src={asset(selected,'cover')} alt={`Portada de ${selected.title}`} width="1280" height="720"/><div className="hero-overlay"><div className="hero-copy">
     <div className="detail-title"><img src={asset(selected,'icon')} alt=""/><div><p className="eyebrow">{selected.genre.toUpperCase()} · v{selected.version}</p><h1>{selected.title}</h1></div></div>
     <p>{selected.description}</p>{OFFLINE_SLUGS.has(selected.slug)&&<p className="offline-note">{selected.slug==='nexora-merge'?'Funciona sin conexión. Récord guardado en este dispositivo; sin ranking global.':'Funciona sin conexión una vez cargado. Las puntuaciones se sincronizan al volver Internet.'}</p>}{!hasGameEngine(selected)&&<p className="engine-notice">Este título aún no tiene un motor de juego conectado.</p>}<div className="hero-meta">{statusBadge(selected.status)}{OFFLINE_SLUGS.has(selected.slug)&&<span className="offline-pill">OFFLINE</span>}<span>{selected.devices.join(' · ')}</span><span>Publicado {fmt(selected.published_at)}</span></div>
     <div className="row"><button className="primary play-now" disabled={!playable(selected)} onClick={()=>play(selected)}><Play size={21} fill="currentColor"/> {launchLabel(selected)}</button>
     <button className="ghost-light" onClick={()=>toggleLibrary(selected)}>{library.includes(selected.slug)?<BookmarkCheck size={19}/>:<Bookmark size={19}/>} {library.includes(selected.slug)?'En Library':'Guardar'}</button>{selected.slug==='nexora-merge'?null:voteButtons(selected,true)}</div>
    </div></div></section>
    <div className="tabs" role="tablist"><button className={detailTab==='overview'?'active':''} onClick={()=>setDetailTab('overview')}>Resumen</button>
    <button className={detailTab==='updates'?'active':''} onClick={()=>setDetailTab('updates')}>Actualizaciones</button></div>
    {detailTab==='overview'&&<div className="detail-grid"><article className="panel"><h2>Información</h2><dl><div><dt>Género</dt><dd>{selected.genre}</dd></div><div><dt>Estado</dt><dd>{statusLabel(selected.status)}</dd></div>
     <div><dt>Versión</dt><dd>v{selected.version}</dd></div><div><dt>Compatibilidad</dt><dd>{selected.devices.join(', ')}</dd></div><div><dt>Problemas conocidos</dt><dd>{selected.known_issues||'Ninguno'}</dd></div></dl></article>
     <article className="panel"><h2>{selected.slug==='nexora-merge'?'Modo sin conexión':'Valoración de la comunidad'}</h2>{selected.slug==='nexora-merge'?<p>Las partidas y el récord se guardan en este dispositivo. Las funciones de cuenta y clasificación global no están disponibles para este título.</p>:<>{voteButtons(selected,true)}<p>{user?'Puedes cambiar tu voto o retirarlo pulsando de nuevo.':'Inicia sesión para votar. Los contadores son reales.'}</p></>}</article></div>}
    {detailTab==='updates'&&<section>{releasesFor(selected).length?releasesFor(selected).map(releaseCard):<p className="empty">No hay actualizaciones publicadas para este juego.</p>}</section>}
   </>}

   {section==='admin'&&isAdmin&&<Admin games={games} reload={load} statusBadge={statusBadge}/>}
   {section==='admin'&&!isAdmin&&<div className="empty-panel"><ShieldCheck size={30}/><p>Panel reservado a administradores autorizados.</p></div>}
   <footer><span className="logo-mark small">N</span><p><b>NEXORA V{APP_VERSION}</b> · Plataforma independiente · Catálogo de juegos en expansión</p><button className="text-button" onClick={()=>go('status')}>Estado {statusLabel(health)}</button></footer>
  </main>

  {moreOpen&&<div className="sheet-backdrop" onClick={()=>setMoreOpen(false)}><section className="more-sheet" onClick={e=>e.stopPropagation()} aria-label="Más secciones">
   <div className="sheet-head"><h2>Más en NEXORA</h2><button className="icon-button" onClick={()=>setMoreOpen(false)} aria-label="Cerrar"><X size={21}/></button></div>
   {nav.filter(n=>['devices','updates','status','about'].includes(n.id)).map(({id,label,Icon})=><button key={id} className="sheet-link" onClick={()=>go(id)}><Icon size={21}/>{label}<ChevronRight size={18}/></button>)}
  </section></div>}
  <nav className="mobile-nav" aria-label="Navegación móvil">
   {nav.filter(n=>mobilePrimary.includes(n.id)).map(({id,label,Icon})=><button key={id} className={section===id||(id==='explore'&&section==='game')?'active':''} onClick={()=>go(id)}><Icon size={22}/><span>{label==='QUICK PLAY'?'PLAY':label==='LIBRARY'?'LIBRARY':label}</span></button>)}
   <button className={moreOpen||['devices','updates','status','about'].includes(section)?'active':''} onClick={()=>setMoreOpen(true)}><MoreHorizontal size={22}/><span>MORE</span></button>
  </nav>
 </div>
}

function Admin({games,reload,statusBadge}:{games:Game[];reload:()=>void;statusBadge:(s:string)=>any}){
 const [gameId,setGameId]=useState(games[0]?.id||'');const game=games.find(g=>g.id===gameId)||games[0];
 const [form,setForm]=useState<any>({});const [release,setRelease]=useState({version:'',title:'',notes:'',fixes:'',known_issues:''});
 const [incident,setIncident]=useState({title:'',status:'INVESTIGATING',message:''});const [reports,setReports]=useState<any[]>([]);const [msg,setMsg]=useState('');
 const [newGame,setNewGame]=useState({title:'',description:'',genre:'Arcade',cover_url:'',status:'DEVELOPMENT',version:'0.1.0',devices:['Windows','Android','iPhone'] as string[]});
 useEffect(()=>{if(game)setForm({...game})},[game?.id]);
 const loadReports=useCallback(()=>{supabase?.from('comment_reports').select('*,game_comments(body,hidden)').order('created_at',{ascending:false}).then(({data})=>setReports(data||[]))},[]);
 useEffect(loadReports,[loadReports]);
 if(!game)return <p className="empty">No hay juegos para administrar.</p>;
 const done=(error:any,ok:string)=>{setMsg(error?error.message:ok);reload();loadReports()};
 const toggleDevice=(list:string[],d:string,set:(v:string[])=>void)=>set(list.includes(d)?list.filter(x=>x!==d):[...list,d]);
 const deviceChecks=(list:string[],set:(v:string[])=>void)=><div className="checks">{devices.map(d=><label key={d}><input type="checkbox" checked={list.includes(d)} onChange={()=>toggleDevice(list,d,set)}/>{d}</label>)}</div>;
 return <><div className="page-head"><p className="eyebrow">NEXORA ADMIN</p><h1>Administración</h1><p>Solo visible y operable con rol admin verificado por RLS.</p></div>
 {msg&&<p className="form-msg panel">{msg}</p>}
 <section className="panel admin-panel"><h2>Juego seleccionado</h2><label>Editar, publicar e incidencias se aplican a<select value={game.id} onChange={e=>setGameId(e.target.value)}>{games.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label>
 <div className="form-grid"><label>Nombre<input value={form.title||''} onChange={e=>setForm({...form,title:e.target.value})}/></label>
 <label>Género<input value={form.genre||''} onChange={e=>setForm({...form,genre:e.target.value})}/></label>
 <label>Versión<input value={form.version||''} onChange={e=>setForm({...form,version:e.target.value})}/></label>
 <label>Estado<select value={form.status||'DEVELOPMENT'} onChange={e=>setForm({...form,status:e.target.value})}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
 <label className="span2">Portada URL<input placeholder="/assets/skyhop/cover.webp o URL pública" value={form.cover_url||''} onChange={e=>setForm({...form,cover_url:e.target.value||null})}/></label>
 <label className="span2">Descripción<textarea value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})}/></label>
 <label className="span2">Problemas conocidos<textarea value={form.known_issues||''} onChange={e=>setForm({...form,known_issues:e.target.value})}/></label></div>
 <h3>Compatibilidad</h3>{deviceChecks(form.devices||[],v=>setForm({...form,devices:v}))}
 <div className="row"><button className="primary" onClick={async()=>{const {error}=await supabase!.from('games').update({title:form.title,genre:form.genre,version:form.version,status:form.status,cover_url:form.cover_url,description:form.description,known_issues:form.known_issues,devices:form.devices}).eq('id',game.id);done(error,'Juego actualizado')}}>Guardar cambios</button>
 <button onClick={async()=>{if(confirm(`¿Retirar ${game.title}?`)){const {error}=await supabase!.from('games').update({status:'RETIRED'}).eq('id',game.id);done(error,'Juego retirado')}}}>Retirar juego</button>{statusBadge(game.status)}</div></section>

 <div className="admin-grid"><section className="panel admin-panel"><h2>Publicar actualización para {game.title}</h2>
 {(['version','title','notes','fixes','known_issues'] as const).map(k=><label key={k}>{k==='version'?'Versión':k==='title'?'Título':k==='notes'?'Novedades y mejoras':k==='fixes'?'Correcciones':'Problemas conocidos'}
 {k==='version'||k==='title'?<input value={release[k]} onChange={e=>setRelease({...release,[k]:e.target.value})}/>:<textarea value={release[k]} onChange={e=>setRelease({...release,[k]:e.target.value})}/>}</label>)}
 <button className="primary" onClick={async()=>{const {error}=await supabase!.from('game_releases').insert({game_id:game.id,...release});done(error,`Actualización publicada en ${game.title}`)}}>Publicar en {game.title}</button></section>

 <section className="panel admin-panel"><h2>Abrir incidencia en {game.title}</h2><label>Título<input value={incident.title} onChange={e=>setIncident({...incident,title:e.target.value})}/></label>
 <label>Estado<select value={incident.status} onChange={e=>setIncident({...incident,status:e.target.value})}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Mensaje<textarea value={incident.message} onChange={e=>setIncident({...incident,message:e.target.value})}/></label>
 <button className="primary" onClick={async()=>{const {error}=await supabase!.from('incidents').insert({game_id:game.id,...incident});done(error,`Incidencia abierta en ${game.title}`)}}>Abrir incidencia</button></section></div>

 <section className="panel admin-panel"><h2>Añadir juego</h2><div className="form-grid">
 <label>Nombre<input value={newGame.title} onChange={e=>setNewGame({...newGame,title:e.target.value})}/></label>
 <label>Género<input value={newGame.genre} onChange={e=>setNewGame({...newGame,genre:e.target.value})}/></label>
 <label>Versión<input value={newGame.version} onChange={e=>setNewGame({...newGame,version:e.target.value})}/></label>
 <label>Estado<select value={newGame.status} onChange={e=>setNewGame({...newGame,status:e.target.value})}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
 <label className="span2">Portada URL<input value={newGame.cover_url} onChange={e=>setNewGame({...newGame,cover_url:e.target.value})}/></label>
 <label className="span2">Descripción<textarea value={newGame.description} onChange={e=>setNewGame({...newGame,description:e.target.value})}/></label></div>
 {deviceChecks(newGame.devices,v=>setNewGame({...newGame,devices:v}))}
 <button className="primary" onClick={async()=>{const slug=newGame.title.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const {error}=await supabase!.from('games').insert({slug,title:newGame.title,description:newGame.description,genre:newGame.genre,cover_url:newGame.cover_url||null,devices:newGame.devices,status:newGame.status,version:newGame.version});done(error,'Juego añadido')}}>Añadir juego</button></section>

 <section className="panel admin-panel"><h2>Moderación y denuncias</h2>{reports.map(r=><article className="report" key={r.id}><p><b>{r.reason}</b> · {fmt(r.created_at)}</p><p>{r.game_comments?.body||'Comentario no disponible'}{r.game_comments?.hidden?' · oculto':''}</p>
 <div className="row"><button onClick={async()=>{const {error}=await supabase!.from('game_comments').update({hidden:true}).eq('id',r.comment_id);done(error,'Comentario ocultado')}}>Ocultar</button>
 <button onClick={async()=>{const {error}=await supabase!.from('game_comments').update({hidden:false}).eq('id',r.comment_id);done(error,'Comentario restaurado')}}>Restaurar</button>
 <button onClick={async()=>{if(confirm('¿Eliminar comentario denunciado?')){const {error}=await supabase!.from('game_comments').delete().eq('id',r.comment_id);done(error,'Comentario eliminado')}}}>Eliminar</button>
 <button onClick={async()=>{const {error}=await supabase!.from('comment_reports').delete().eq('id',r.id);done(error,'Denuncia descartada')}}>Descartar denuncia</button></div></article>)}
 {!reports.length&&<p className="empty">Sin denuncias pendientes.</p>}</section></>
}
