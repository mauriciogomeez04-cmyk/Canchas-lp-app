import {createClient} from '@supabase/supabase-js'
export const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!)
export const ZONAS=['Tolosa','Centro','Gonnet','City Bell','Los Hornos']
export const fecha=(d:string)=>new Date(d).toLocaleString('es-AR',{weekday:'short',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})
export async function run(q:PromiseLike<{error:{message:string}|null}>,ok:string){const{error}=await q;alert(error?error.message:ok);return !error}
