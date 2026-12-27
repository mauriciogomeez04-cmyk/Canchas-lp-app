'use client'
import {useState} from 'react'
import {db,ZONAS,fecha,run} from '@/lib/supabase'
import {Estado,Sheet,useRows,useMe} from '@/components/Shell'
const mock=[{id:'m',mock:true,zona:'Tolosa',fecha:new Date(Date.now()+864e5).toISOString(),posicion:'Arquero',cupos:1}]
export default function Falta1(){
 const {perfil}=useMe(),[open,set]=useState(false)
 const s=useRows(()=>db.from('partidos').select('*').gt('cupos',0).gt('fecha',new Date().toISOString()).order('fecha'),mock)
 const sumar=async(id:string)=>{if(!perfil)return location.assign('/perfil');if(await run(db.rpc('sumarme',{p_partido:id}),'¡Adentro!'))s.load()}
 const share=(p:any)=>window.open('https://wa.me/?text='+encodeURIComponent(`Falta ${p.cupos} (${p.posicion}) en ${p.zona}, ${fecha(p.fecha)}. Sumate: ${location.origin}/falta1#${p.id}`))
 const publicar = async (f: FormData) => {
  const payload = {
    posicion: String(f.get('posicion') ?? ''),
    zona: String(f.get('zona') ?? ''),
    cupos: Number(f.get('cupos') ?? 1),
    fecha: new Date(String(f.get('fecha') ?? '')).toISOString(),
    capitan_a: perfil.id,
    equipo_a: [perfil.id],
  };
  if (await run(db.from('partidos').insert(payload), 'Publicado')) {
    set(false);
    s.load();
  }
};
 return <><h1 className="text-3xl font-black">Falta 1</h1>
  <button className="btn" onClick={()=>perfil?set(true):location.assign('/perfil')}>Publicar Falta 1</button><Estado s={s}/>
  {s.rows.map(p=><article key={p.id} id={p.id} className="card space-y-2"><h2 className="text-xl font-black">{p.posicion}, faltan {p.cupos}</h2><p>{p.zona}, {fecha(p.fecha)}</p>
   <div className="flex gap-2"><button className="btn" disabled={p.mock} onClick={()=>sumar(p.id)}>Sumarme</button><button className="btn" disabled={p.mock} onClick={()=>share(p)}>WhatsApp</button></div></article>)}
  {open&&<Sheet title="Publicar Falta 1" onClose={()=>set(false)}><form action={publicar} className="space-y-2">
   <select name="zona" className="input">{ZONAS.map(z=><option key={z}>{z}</option>)}</select>
   <input name="fecha" type="datetime-local" required className="input"/>
   <select name="posicion" className="input">{['Cualquiera','Arquero','Defensor','Mediocampista','Delantero'].map(z=><option key={z}>{z}</option>)}</select>
   <input name="cupos" type="number" min="1" max="13" defaultValue="1" className="input"/>
   <button className="btn">Publicar</button></form></Sheet>}</>
}
