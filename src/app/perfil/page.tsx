'use client'
import {useState,useEffect} from 'react'
import Link from 'next/link'
import {db,fecha,run} from '@/lib/supabase'
import {Login,Sheet,useMe} from '@/components/Shell'
export default function Perfil(){
 const {perfil:p,ready,reload}=useMe(),[open,set]=useState(false),[ult,setU]=useState<any>(null)
 useEffect(()=>{if(p)db.from('partidos').select('*').or(`capitan_a.eq.${p.id},capitan_b.eq.${p.id}`).in('estado',['abierto','pendiente']).lt('fecha',new Date().toISOString()).order('fecha',{ascending:false}).limit(1).then(({data})=>setU(data?.[0]??null))},[p])
 if(!ready)return <p>Cargando…</p>
 if(!p)return <Login/>
 const foto=async(file?:File)=>{if(!file)return
  // recorta y convierte a JPG
  const img=await createImageBitmap(file),c=document.createElement('canvas'),m=Math.min(img.width,img.height);c.width=c.height=400
  c.getContext('2d')!.drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,400,400)
  const blob=await new Promise<Blob>(r=>c.toBlob(b=>r(b!),'image/jpeg',.85)),path=`${p.id}/avatar.jpg`
  const {error}=await db.storage.from('avatars').upload(path,blob,{upsert:true,contentType:'image/jpeg'})
  if(error)return alert(error.message)
  await db.from('profiles').update({avatar_url:db.storage.from('avatars').getPublicUrl(path).data.publicUrl+'?v='+Date.now()}).eq('id',p.id);reload()}
 const guardar = async (f: FormData) => {
  const payload = {
    nombre: String(f.get('nombre') ?? ''),
    posicion: String(f.get('posicion') ?? ''),
    zona: String(f.get('zona') ?? ''),
  };
  if (await run(db.from('profiles').update(payload).eq('id', p.id), 'Guardado')) reload();
};
 const resultado=async(f:FormData)=>{const n=(k:string)=>Number(f.get(k));const mios=p.id===ult.capitan_a?n('a'):n('b')
  if(n('goles')>mios)return alert('Tus goles no pueden superar los de tu equipo')
  if(await run(db.rpc('cargar_resultado',{p_partido:ult.id,p_a:n('a'),p_b:n('b'),p_goles:n('goles')}),'Resultado cargado')){set(false);setU(null);reload()}}
 return <><div className="flex flex-col items-center">
   <label className="grid size-28 cursor-pointer place-items-center overflow-hidden rounded-full border-4 border-black bg-white text-3xl font-black">
    {p.avatar_url?<img src={p.avatar_url} alt="Mi foto" className="size-full object-cover"/>:(p.nombre||'?').slice(0,2).toUpperCase()}
    <input type="file" accept="image/*" className="sr-only" onChange={e=>foto(e.target.files?.[0])}/></label><p className="text-sm">Tocá para cambiar la foto</p></div>
  <form action={guardar} className="card space-y-2">{[['nombre','Nombre o apodo'],['posicion','Posición'],['barrio','Barrio']].map(([k,l])=><input key={k} name={k} aria-label={l} placeholder={l} defaultValue={p[k]??''} className="input"/>)}<button className="btn">Guardar</button></form>
  <div className="grid grid-cols-3 gap-2 text-center">{[['PJ',p.pj],['PG',p.pg],['PE',p.pe],['PP',p.pp],['Goles',p.goles],['Racha',p.racha>0?`${p.racha}G`:p.racha<0?`${-p.racha}P`:0]].map(([l,v])=><div key={l} className="card"><b className="text-3xl">{v}</b><p>{l}</p></div>)}</div>
  <button className="btn" disabled={!ult} onClick={()=>set(true)}>{ult?'Cargar resultado del último turno':'Sin resultados pendientes'}</button>
  {p.rol==='admin'&&<Link href="/admin" className="block text-center underline">Panel de administración</Link>}
  <button className="w-full underline" onClick={()=>db.auth.signOut()}>Cerrar sesión</button>
  {open&&ult&&<Sheet title={`Partido del ${fecha(ult.fecha)}`} onClose={()=>set(false)}><form action={resultado} className="space-y-2">
   {[['a','Goles Equipo A'],['b','Goles Equipo B'],['goles','Tus goles']].map(([k,l])=><label key={k} className="block font-bold">{l}<input name={k} type="number" min="0" required className="input"/></label>)}
   <button className="btn">Enviar resultado</button></form></Sheet>}</>
}
