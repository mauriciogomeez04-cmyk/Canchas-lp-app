-- Ejecutar en SQL Editor. Solo agrega columnas, funciones y políticas. Probar primero en un proyecto de prueba.
alter table profiles add column if not exists nombre text, add column if not exists posicion text, add column if not exists barrio text, add column if not exists avatar_url text,
 add column if not exists rol text default 'jugador', add column if not exists estado text default 'activo', add column if not exists last_seen timestamptz,
 add column if not exists pj int default 0, add column if not exists pg int default 0, add column if not exists pe int default 0, add column if not exists pp int default 0,
 add column if not exists goles int default 0, add column if not exists racha int default 0;
alter table canchas add column if not exists nombre text, add column if not exists zona text, add column if not exists formato text, add column if not exists fee int default 0, add column if not exists sponsor text;
alter table turnos add column if not exists cancha_id uuid references canchas(id), add column if not exists inicio timestamptz, add column if not exists precio int, add column if not exists estado text default 'disponible', add column if not exists reservado_por uuid;
alter table partidos add column if not exists zona text, add column if not exists fecha timestamptz, add column if not exists posicion text, add column if not exists cupos int default 1,
 add column if not exists capitan_a uuid, add column if not exists capitan_b uuid, add column if not exists equipo_a uuid[] default '{}', add column if not exists equipo_b uuid[] default '{}',
 add column if not exists res_a jsonb, add column if not exists res_b jsonb, add column if not exists estado text default 'abierto';
alter table clasificados add column if not exists user_id uuid, add column if not exists titulo text, add column if not exists talle text, add column if not exists precio int, add column if not exists zona text,
 add column if not exists contacto text, add column if not exists foto_url text, add column if not exists reportado boolean default false, add column if not exists oculto boolean default false, add column if not exists created_at timestamptz default now();

create or replace function es_admin() returns boolean language sql security definer set search_path=public as $$select exists(select 1 from profiles where id=auth.uid() and rol='admin' and estado='activo')$$;
create or replace function activo() returns boolean language sql security definer set search_path=public as $$select exists(select 1 from profiles where id=auth.uid() and estado='activo')$$;

-- Nadie se autoasigna rol, estado ni estadísticas
create or replace function proteger_perfil() returns trigger language plpgsql set search_path=public as $$
begin
 if current_user in('anon','authenticated') and not es_admin() then
  if tg_op='INSERT' then new.rol:='jugador';new.estado:='activo';new.pj:=0;new.pg:=0;new.pe:=0;new.pp:=0;new.goles:=0;new.racha:=0;
  else new.rol:=old.rol;new.estado:=old.estado;new.pj:=old.pj;new.pg:=old.pg;new.pe:=old.pe;new.pp:=old.pp;new.goles:=old.goles;new.racha:=old.racha; end if;
 end if; return new; end$$;
drop trigger if exists t_perfil on profiles;
create trigger t_perfil before insert or update on profiles for each row execute function proteger_perfil();

alter table profiles enable row level security; alter table canchas enable row level security; alter table turnos enable row level security; alter table partidos enable row level security; alter table clasificados enable row level security;
create policy p_ver on profiles for select using(id=auth.uid() or es_admin());
create policy p_alta on profiles for insert with check(id=auth.uid());
create policy p_edit on profiles for update using(id=auth.uid() or es_admin());
create policy c_ver on canchas for select using(true);
create policy t_ver on turnos for select using(true);
create policy m_ver on partidos for select using(true);
create policy m_alta on partidos for insert with check(activo() and capitan_a=auth.uid() and equipo_a=array[auth.uid()] and capitan_b is null and equipo_b='{}' and estado='abierto' and res_a is null and res_b is null and cupos between 1 and 13);
create policy v_ver on clasificados for select using(not oculto or es_admin());
create policy v_alta on clasificados for insert with check(activo() and user_id=auth.uid() and not oculto);
create policy v_mod on clasificados for update using(es_admin());
create policy v_del on clasificados for delete using(es_admin());

create or replace function reservar_turno(p_turno uuid) returns void language plpgsql security definer set search_path=public as $$
begin if not activo() then raise 'No autorizado'; end if;
 update turnos set estado='reservado',reservado_por=auth.uid() where id=p_turno and estado='disponible' and inicio>now();
 if not found then raise 'El turno ya no está disponible'; end if; end$$;

create or replace function sumarme(p_partido uuid) returns void language plpgsql security definer set search_path=public as $$
begin if not activo() then raise 'No autorizado'; end if;
 update partidos set cupos=cupos-1, capitan_b=coalesce(capitan_b,auth.uid()), equipo_b=equipo_b||auth.uid()
 where id=p_partido and cupos>0 and fecha>now() and not auth.uid()=any(equipo_a||equipo_b);
 if not found then raise 'Sin cupo o ya estás anotado'; end if; end$$;

create or replace function reportar(p_id uuid) returns void language sql security definer set search_path=public as $$update clasificados set reportado=true where id=p_id and activo()$$;

create or replace function aplicar(p partidos, r jsonb) returns void language plpgsql security definer set search_path=public as $$
declare u uuid; d int;
begin
 foreach u in array p.equipo_a||p.equipo_b loop
  d:=sign((r->>'a')::int-(r->>'b')::int); if u=any(p.equipo_b) then d:=-d; end if;
  update profiles set pj=pj+1, pg=pg+(d=1)::int, pe=pe+(d=0)::int, pp=pp+(d=-1)::int,
   racha=case when d=1 then greatest(racha,0)+1 when d=-1 then least(racha,0)-1 else 0 end where id=u;
 end loop;
 update profiles set goles=goles+coalesce((p.res_a->>'g')::int,0) where id=p.capitan_a;
 update profiles set goles=goles+coalesce((p.res_b->>'g')::int,0) where id=p.capitan_b;
 update partidos set estado='validado',cupos=0 where id=p.id;
end$$;
revoke execute on function aplicar from public,anon,authenticated;

create or replace function cargar_resultado(p_partido uuid,p_a int,p_b int,p_goles int) returns void language plpgsql security definer set search_path=public as $$
declare p partidos; r jsonb:=jsonb_build_object('a',p_a,'b',p_b,'g',p_goles);
begin
 select * into p from partidos where id=p_partido for update;
 if not found or not activo() or p.fecha>now() or p.estado not in('abierto','pendiente') or p.capitan_b is null then raise 'No se puede cargar este partido'; end if;
 if least(p_a,p_b,p_goles)<0 then raise 'Valores inválidos'; end if;
 if auth.uid()=p.capitan_a and p.res_a is null then
  if p_goles>p_a then raise 'Goles por encima del tope'; end if; p.res_a:=r;
 elsif auth.uid()=p.capitan_b and p.res_b is null then
  if p_goles>p_b then raise 'Goles por encima del tope'; end if; p.res_b:=r;
 else raise 'No sos capitán o ya cargaste'; end if;
 update partidos set res_a=p.res_a,res_b=p.res_b,estado='pendiente' where id=p.id;
 if p.res_a is not null and p.res_b is not null then
  if p.res_a->'a'=p.res_b->'a' and p.res_a->'b'=p.res_b->'b' then perform aplicar(p,r);
  else update partidos set estado='en_revision' where id=p.id; end if;
 end if;
end$$;

create or replace function resolver_partido(p_partido uuid,p_lado text) returns void language plpgsql security definer set search_path=public as $$
declare p partidos;
begin
 select * into p from partidos where id=p_partido and estado='en_revision' for update;
 if not found or not es_admin() then raise 'No autorizado'; end if;
 perform aplicar(p, case when p_lado='A' then p.res_a else p.res_b end);
end$$;
