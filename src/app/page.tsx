'use client'
import {useState} from 'react'
import {db,ZONAS,fecha,run} from '@/lib/supabase'
import {Chips,Estado,useRows,useMe} from '@/components/Shell'
const mock=[{id:'m',mock:true,nombre:'Complejo de ejemplo',zona:'Tolosa',formato:'F5',fee:500,sponsor:'Tercer Tiempo: beneficio de ejemplo',turnos:[{id:'t',inicio:new Date(Date.now()+864e5).toISOString(),precio:30000,estado:'disponible'}]}]
export default function Canchas(){
 const [zona,setZ]=useState('Todas'),[f,setF]=useState('Todas'),{perfil}=useMe()
 const s=useRows(()=>db.from('canchas').select('*,turnos(*)'),mock)
 const reservar=async(id:string)=>{if(!perfil)return location.assign('/perfil');if(await run(db.rpc('reservar_turno',{p_turno:id}),'¡Turno reservado!'))s.load()}
 return <><h1 className="text-3xl font-black">¿Dónde jugamos?</h1>
  <Chips items={ZONAS} value={zona} onChange={setZ}/><Chips items={['F5','F7']} value={f} onChange={setF}/><Estado s={s}/>
  {s.rows.filter(c=>(zona==='Todas'||c.zona===zona)&&(f==='Todas'||c.formato===f)).map(c=><article key={c.id} className="card space-y-2">
   <h2 className="text-xl font-black">{c.nombre} <span className="text-sm">{c.formato}, {c.zona}</span></h2>
   {c.sponsor&&<p className="rounded-lg bg-yellow-200 p-2 text-sm">🍻 {c.sponsor}</p>}
   {c.turnos.filter((t:any)=>t.estado==='disponible'&&new Date(t.inicio)>new Date()).map((t:any)=><div key={t.id} className="flex items-center justify-between gap-2 border-t pt-2">
    <div><b>{fecha(t.inicio)}</b><p className="text-sm">${t.precio} + fee ${c.fee} (10.º turno sin fee)</p></div>
    <button className="btn !w-auto" disabled={c.mock} onClick={()=>reservar(t.id)}>Reservar</button></div>)}
  </article>)}</>
}
