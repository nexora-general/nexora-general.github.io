// Genera public/catalog.json solo con datos públicos. Sin secretos:
// usa únicamente VITE_SUPABASE_URL y la clave publishable si están en el entorno.
// Nunca rompe la compilación: sin variables o con error de red usa el fallback honesto.
import {writeFile} from 'node:fs/promises';
const devices=['Windows','macOS','Linux','Android','iPhone','Tablet','Chromebook'];
const fallback=[
 {slug:'skyhop',title:'SKYHOP',description:'Un arcade rápido y original: haz ascender a tu pájaro, atraviesa los huecos entre tuberías y supera tu récord.',genre:'Arcade',cover_url:null,devices,status:'OPERATIONAL',version:'1.0.0',published_at:'2026-12-18T00:00:00.000Z',known_issues:'',offline:true,source:'supabase'},
 {slug:'nexora-merge',title:'NEXORA MERGE',description:'Un puzzle arcade offline: combina fichas iguales, crea números mayores y supera tu récord local.',genre:'Puzzle',cover_url:'/assets/nexora/merge-cover.svg',devices,status:'OPERATIONAL',version:'1.0.0',published_at:'2026-12-19T00:00:00.000Z',known_issues:'Récord guardado localmente; no incluye ranking global.',offline:true,source:'local'}];
let games=fallback;
const url=process.env.VITE_SUPABASE_URL,key=process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if(url&&key){try{
 const select='slug,title,description,genre,cover_url,devices,status,version,published_at,known_issues';
 const r=await fetch(`${url}/rest/v1/games?select=${select}&order=published_at.desc`,{headers:{apikey:key,Authorization:`Bearer ${key}`}});
 if(r.ok){const rows=await r.json();
  if(Array.isArray(rows)&&rows.length)games=[...rows.map(g=>({...g,offline:g.slug==='skyhop',source:'supabase'})),fallback[1]]}
}catch{/* fallback honesto, sin romper el build */}}
try{
 await writeFile(new URL('../public/catalog.json',import.meta.url),JSON.stringify({generated_at:new Date().toISOString(),games},null,2));
 console.log(`catalog.json: ${games.length} juegos`);
}catch(error){console.warn(`catalog.json no regenerado: ${error.message}`)}
