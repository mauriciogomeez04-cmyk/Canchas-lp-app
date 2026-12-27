'use client'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {createContext,useContext,useEffect,useState,useCallback} from 'react'
import {db,run} from '@/lib/supabase'
const Ctx=createContext<{perfil:any,ready:boolean,reload:()=>Promise<void>}>({perfil:null,ready:false,reload:async()=>{}})
export const useMe=()=>useContext(Ctx)
export function Shell({children}:{children:React.ReactNode}){
 const [perfil,setP]=useState<any>(null),[ready,setR]=useState(false),path=usePathname()
 const reload=useCallback(async()=>{
  const u=(await db.auth.getSession()).data.session?.user
  if(!u){setP(null);setR(true);return}
  await db.from('profiles').upsert({id:u.id},{onConflict:'id',ignoreDuplicates:true})
  const {data}=await db.from('profiles').select('*').eq('id',u.id).single()
  await db.from('profiles').update({last_seen:new Date().toISOString()}).eq('id',u.id)
  setP(data);setR(true)},[])
 useEffect(()=>{reload();const{data}=db.auth.onAuthStateChange(()=>{setTimeout(reload,0)});return()=>data.subscription.unsubscribe()},[reload])
 return <Ctx.Provider value={{perfil,ready,reload}}>
  <main className="mx-auto max-w-md space-y-3 p-4 pb-28">{perfil?.estado==='suspendido'?<p className="card">Tu cuenta está suspendida.</p>:children}</main>
  <nav className="fixed inset-x-0 bottom-0 grid grid-cols-4 border-t-2 border-black bg-white pb-[env(safe-area-inset-bottom)]">
   {[['/','🏟️','Canchas'],['/falta1','🙋','Falta 1'],['/vestuario','👟','Vestuario'],['/perfil','👤','Mi Perfil']].map(([h,i,t])=>
    <Link key={h} href={h} className={`py-2 text-center text-xs font-bold ${path===h?'bg-[#0b5d3b] text-white':''}`}><div className="text-xl">{i}</div>{t}</Link>)}
  </nav></Ctx.Provider>
}
export function Login(){
 const [email,set]=useState('')
 return <div className="card space-y-2"><h2 className="font-bold">Entrá con tu email</h2>
  <input className="input" type="email" placeholder="vos@mail.com" value={email} onChange={e=>set(e.target.value)}/>
  <button className="btn" onClick={()=>run(db.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+'/perfil'}}),'Te mandamos un link. Revisá tu correo.')}>Recibir link</button></div>
}
export function Chips({items,value,onChange}:{items:string[],value:string,onChange:(v:string)=>void}){
 return <div className="flex gap-2 overflow-x-auto">{['Todas',...items].map(i=><button key={i} onClick={()=>onChange(i)} className={`shrink-0 rounded-full border-2 border-black px-3 py-2 text-sm font-bold ${value===i?'bg-black text-white':'bg-white'}`}>{i}</button>)}</div>
}
export function Sheet({title,onClose,children}:{title:string,onClose:()=>void,children:React.ReactNode}){
 return <div className="fixed inset-0 z-20 flex items-end bg-black/50" onClick={onClose}><div className="mx-auto max-h-[85dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-2xl bg-white p-4 pb-8" onClick={e=>e.stopPropagation()}><h2 className="text-xl font-black">{title}</h2>{children}</div></div>
}
// Devuelve mock solo si la consulta salió bien y no trajo filas
export function useRows(q:()=>PromiseLike<any>,mock:any[]=[]){
 const [s,set]=useState<{rows:any[],error:string,loading:boolean}>({rows:[],error:'',loading:true})
 const load=useCallback(async()=>{const{data,error}=await q();set({rows:error?[]:data.length?data:mock,error:error?.message??'',loading:false})},[])
 useEffect(()=>{load()},[load])
 return {...s,load}
}
export const Estado=({s}:{s:{rows:any[],error:string,loading:boolean}})=><>{s.loading?<p>Cargando…</p>:s.error?<p className="card">No se pudo cargar: {s.error}</p>:!s.rows.length&&<p className="card">Todavía no hay nada por acá.</p>}</>
