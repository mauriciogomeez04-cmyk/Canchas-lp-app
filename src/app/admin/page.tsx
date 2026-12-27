'use client'
import {db,fecha,run} from '@/lib/supabase'
import {Estado,useRows,useMe} from '@/components/Shell'
export default function Admin(){const {perfil,ready}=useMe();return !ready?<p>Cargando…</p>:perfil?.rol==='admin'?<Panel/>:<p className="card">Sin acceso.</p>}
function Panel(){
 const u=useRows(()=>db.from('profiles').select('*').order('last_seen',{ascending:false}))
 const c=useRows(()=>db.from('clasificados').select('*').eq('reportado',true))
 const p=useRows(()=>db.from('partidos').select('*').eq('estado','en_revision'))
 const go=async(q:any,l:()=>void)=>{if(confirm('¿Confirmás?')&&await run(q,'Listo'))l()}
 const upd=(id:string,v:object)=>go(db.from('profiles').update(v).eq('id',id),u.load)
 return <><h1 className="text-3xl font-black">Admin</h1>
  <h2 className="font-black">Usuarios</h2><Estado s={u}/>{u.rows.map(x=><div key={x.id} className="card"><b>{x.nombre||x.id.slice(0,8)}</b><p className="text-sm">{x.rol}, {x.estado}, visto {x.last_seen?fecha(x.last_seen):'nunca'}</p>
   <div className="flex gap-4 underline"><button onClick={()=>upd(x.id,{estado:x.estado==='suspendido'?'activo':'suspendido'})}>{x.estado==='suspendido'?'Activar':'Suspender'}</button><button onClick={()=>upd(x.id,{rol:x.rol==='admin'?'jugador':'admin'})}>{x.rol==='admin'?'Quitar admin':'Hacer admin'}</button></div></div>)}
  <h2 className="font-black">Reportados</h2><Estado s={c}/>{c.rows.map(x=><div key={x.id} className="card"><b>{x.titulo}</b><div className="flex gap-4 underline">
   <button onClick={()=>go(db.from('clasificados').update({oculto:true,reportado:false}).eq('id',x.id),c.load)}>Ocultar</button><button onClick={()=>go(db.from('clasificados').delete().eq('id',x.id),c.load)}>Borrar</button></div></div>)}
  <h2 className="font-black">Partidos en revisión</h2><Estado s={p}/>{p.rows.map(x=><div key={x.id} className="card"><p>{fecha(x.fecha)}, {x.zona}</p>
   {[['A',x.res_a],['B',x.res_b]].map(([l,r]:any)=><button key={l} className="btn mt-2" onClick={()=>go(db.rpc('resolver_partido',{p_partido:x.id,p_lado:l}),p.load)}>Vale la carga de {l}: {r?.a} a {r?.b}</button>)}</div>)}</>
}
