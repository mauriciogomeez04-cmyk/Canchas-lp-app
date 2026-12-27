'use client'
import { useState } from 'react'
import { db, ZONAS, run } from '@/lib/supabase'
import { Estado, Sheet, useRows, useMe } from '@/components/Shell'

const mock = [{ id: 'm', mock: true, titulo: 'Botines de ejemplo', talle: '42', precio: 25000, zona: 'Tolosa' }]

export default function Vestuario() {
  const { perfil } = useMe()
  const [open, set] = useState(false)
  const s = useRows(() => db.from('clasificados').select('*').eq('oculto', false).order('created_at', { ascending: false }), mock)

  const publicar = async (f: FormData) => {
    const file = f.get('foto') as File
    f.delete('foto')
    const path = `${perfil.id}/clasificados/${crypto.randomUUID()}`
    const { error } = await db.storage.from('avatars').upload(path, file)
    if (error) return alert(error.message)
    const foto_url = db.storage.from('avatars').getPublicUrl(path).data.publicUrl
    const payload = {
      titulo: String(f.get('titulo') ?? ''),
      talle: String(f.get('talle') ?? ''),
      precio: Number(f.get('precio') ?? 0),
      contacto: String(f.get('contacto') ?? ''),
      zona: String(f.get('zona') ?? ''),
      foto_url,
      user_id: perfil.id,
    }
    if (await run(db.from('clasificados').insert(payload), 'Publicado')) {
      set(false)
      s.load()
    }
  }

  return (
    <>
      <h1 className="text-3xl font-black">Vestuario</h1>
      <p className="card text-sm font-bold">La app no intermedia pagos ni entregas. Coordiná directo y revisá el producto antes de pagar.</p>
      <button className="btn" onClick={() => perfil ? set(true) : location.assign('/perfil')}>Publicar</button>
      <Estado s={s} />
      {s.rows.map(c => (
        <article key={c.id} className="card space-y-2">
          {c.foto_url && <img src={c.foto_url} alt={c.titulo} className="h-48 w-full rounded-lg object-cover" />}
          <h2 className="text-xl font-black">{c.titulo}, ${c.precio}</h2>
          <p>Talle {c.talle}, {c.zona}</p>
          {c.contacto && <a className="btn block text-center" href={`https://wa.me/${String(c.contacto).replace(/\D/g, '')}`}>Consultar</a>}
          <button className="underline" disabled={c.mock} onClick={() => perfil ? run(db.rpc('reportar', { p_id: c.id }), 'Reportado') : location.assign('/perfil')}>Reportar</button>
        </article>
      ))}
      {open && (
        <Sheet title="Publicar artículo" onClose={() => set(false)}>
          <form action={publicar} className="space-y-2">
            <input name="foto" type="file" accept="image/*" required className="input" />
            {[['titulo', 'Qué vendés'], ['talle', 'Talle'], ['precio', 'Precio de referencia'], ['contacto', 'WhatsApp (549221…), será público']].map(([k, l]) => (
              <input key={k} name={k} placeholder={l} aria-label={l} required type={k === 'precio' ? 'number' : 'text'} className="input" />
            ))}
            <select name="zona" className="input">{ZONAS.map(z => <option key={z}>{z}</option>)}</select>
            <button className="btn">Publicar</button>
          </form>
        </Sheet>
      )}
    </>
  )
}
