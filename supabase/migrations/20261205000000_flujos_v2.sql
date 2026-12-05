-- Gestión BEK: flujos v2 de casos (aditivo, se puede correr dos veces).
-- No cambia tablas ni políticas RLS existentes: solo agrega tabla, funciones y datos.
-- La app vieja (index.html en Cloudflare) sigue leyendo registros igual que antes.

-- ---------------------------------------------------------------------------
-- 1) Definición de los flujos (un registro por paso)
-- ---------------------------------------------------------------------------
create table if not exists public.bek_flujo (
  tipo       text      not null,
  paso       text      not null,
  etiqueta   text      not null,
  rol        text,                       -- deposito | atencion | administracion | null (fin)
  siguientes text[]    not null default '{}',
  es_inicio  boolean   not null default false,
  primary key (tipo, paso)
);

alter table public.bek_flujo enable row level security;

drop policy if exists "bek_flujo_leer" on public.bek_flujo;
create policy "bek_flujo_leer" on public.bek_flujo
  for select to authenticated
  using (public.bek_es_usuario());

-- ---------------------------------------------------------------------------
-- 2) Helpers de sesión (rol de la app según perfiles)
-- ---------------------------------------------------------------------------
create or replace function public.bek_mi_perfil()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'email', p.email,
    'rol', p.rol,
    'nombre', p.nombre,
    'activo', p.activo,
    'es_admin', coalesce(p.es_admin, false),
    'vistas', coalesce(to_jsonb(p.vistas), '[]'::jsonb)
  )
  from public.perfiles p
  where lower(p.email) = lower(auth.jwt() ->> 'email')
    and p.activo
  limit 1
$$;

create or replace function public.bek_rol_app()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when coalesce(p.es_admin, false) then 'admin'
    when p.rol = 'Depósito' then 'deposito'
    when p.rol = 'Atención' then 'atencion'
    when p.rol = 'Administración' then 'administracion'
    else null
  end
  from public.perfiles p
  where lower(p.email) = lower(auth.jwt() ->> 'email')
    and p.activo
  limit 1
$$;

-- ---------------------------------------------------------------------------
-- 3) Crear caso: valida rol, pedido y duplicados; deja el caso en el paso siguiente al inicio
-- ---------------------------------------------------------------------------
create or replace function public.bek_caso_crear(p_tipo text, p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rol    text := public.bek_rol_app();
  v_quien  text := lower(auth.jwt() ->> 'email');
  v_ini    public.bek_flujo%rowtype;
  v_sig    text;
  v_id     uuid;
  v_ped    text := nullif(trim(coalesce(p_data ->> 'ped', '')), '');
begin
  if v_rol is null then
    raise exception 'Usuario sin acceso activo' using errcode = '42501';
  end if;

  select * into v_ini from public.bek_flujo
   where tipo = p_tipo and es_inicio
   limit 1;
  if not found then
    raise exception 'Tipo de caso desconocido: %', p_tipo;
  end if;

  if v_rol <> 'admin' and v_rol is distinct from v_ini.rol then
    raise exception 'Tu rol no puede crear casos de tipo %', p_tipo using errcode = '42501';
  end if;

  if v_ped is null then
    raise exception 'Falta el número de pedido';
  end if;

  v_sig := v_ini.siguientes[1];
  if v_sig is null then
    raise exception 'El flujo % no tiene paso siguiente', p_tipo;
  end if;

  if exists (
    select 1 from public.registros r
     where r.tipo = p_tipo
       and r.data ->> 'flujo' = 'v2'
       and r.data ->> 'ped' = v_ped
       and coalesce(r.data ->> 'paso', '') <> 'cerrado'
  ) then
    raise exception 'Ya hay un caso abierto de tipo % para el pedido %', p_tipo, v_ped;
  end if;

  insert into public.registros (tipo, data, updated_by)
  values (
    p_tipo,
    p_data || jsonb_build_object(
      'ped', v_ped,
      'paso', v_sig,
      'flujo', 'v2',
      'quien', v_quien,
      'hist', jsonb_build_array(jsonb_build_object(
        'paso', v_ini.paso,
        'a', v_sig,
        'quien', v_quien,
        'cuando', now(),
        'nota', coalesce(p_data ->> 'nota', '')
      ))
    ),
    v_quien
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4) Avanzar caso: bloquea la fila, valida destino y rol del paso actual, agrega historial
-- ---------------------------------------------------------------------------
create or replace function public.bek_caso_avanzar(
  p_id      uuid,
  p_destino text,
  p_nota    text default '',
  p_extra   jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rol   text := public.bek_rol_app();
  v_quien text := lower(auth.jwt() ->> 'email');
  v_reg   public.registros%rowtype;
  v_paso  text;
  v_f     public.bek_flujo%rowtype;
begin
  if v_rol is null then
    raise exception 'Usuario sin acceso activo' using errcode = '42501';
  end if;

  select * into v_reg from public.registros where id = p_id for update;
  if not found then
    raise exception 'Caso inexistente';
  end if;
  if v_reg.data ->> 'flujo' is distinct from 'v2' then
    raise exception 'El caso no usa el flujo v2';
  end if;

  v_paso := v_reg.data ->> 'paso';
  select * into v_f from public.bek_flujo where tipo = v_reg.tipo and paso = v_paso;
  if not found then
    raise exception 'Paso desconocido % para el tipo %', v_paso, v_reg.tipo;
  end if;

  if v_rol <> 'admin' and v_rol is distinct from v_f.rol then
    raise exception 'Este paso lo hace otro rol' using errcode = '42501';
  end if;

  if not (p_destino = any (v_f.siguientes)) then
    raise exception 'Destino % no válido desde el paso %', p_destino, v_paso;
  end if;

  update public.registros
     set data = (coalesce(p_extra, '{}'::jsonb) - 'paso' - 'hist' - 'flujo')
                || data
                || jsonb_build_object(
                     'paso', p_destino,
                     'hist', coalesce(data -> 'hist', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
                       'paso', v_paso,
                       'a', p_destino,
                       'quien', v_quien,
                       'cuando', now(),
                       'nota', coalesce(p_nota, '')
                     ))
                   ),
         updated_by = v_quien,
         updated_at = now()
   where id = p_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5) Permisos de ejecución: solo usuarios logueados
-- ---------------------------------------------------------------------------
revoke all on function public.bek_mi_perfil() from public, anon;
revoke all on function public.bek_rol_app() from public, anon;
revoke all on function public.bek_caso_crear(text, jsonb) from public, anon;
revoke all on function public.bek_caso_avanzar(uuid, text, text, jsonb) from public, anon;
grant execute on function public.bek_mi_perfil() to authenticated;
grant execute on function public.bek_rol_app() to authenticated;
grant execute on function public.bek_caso_crear(text, jsonb) to authenticated;
grant execute on function public.bek_caso_avanzar(uuid, text, text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- 6) Datos de los flujos (fuente: docs-flujos.png). Idempotente.
-- Tipos con sufijo 2 (oca2, stk2, dev2, fal2, cam2): no chocan con los tipos de la app vieja.
-- ---------------------------------------------------------------------------
insert into public.bek_flujo (tipo, paso, etiqueta, rol, siguientes, es_inicio) values
  -- Falta de stock (la crea Depósito)
  ('stk2', 'crea',            'Crea (sin stock)',            'deposito',       '{avisa}',                                   true),
  ('stk2', 'avisa',           'Avisa (3 opciones)',          'atencion',       '{reintegro,envia_otro,espera_stock}',       false),
  ('stk2', 'reintegro',       'Reintegro',                   'administracion', '{cerrado}',                                 false),
  ('stk2', 'envia_otro',      'Envía otro',                  'deposito',       '{cerrado}',                                 false),
  ('stk2', 'espera_stock',    'Espera stock',                'deposito',       '{avisa_seguimiento}',                       false),
  ('stk2', 'avisa_seguimiento','Avisa con link de seguimiento','atencion',     '{cerrado}',                                 false),
  -- Devolución (la crea Atención)
  ('dev2', 'crea',            'Crea (total o parcial)',      'atencion',       '{retira}',                                  true),
  ('dev2', 'retira',          'Retira en el domicilio',      'deposito',       '{reintegro}',                               false),
  ('dev2', 'reintegro',       'Reintegro con link de Drive', 'administracion', '{cerrado}',                                 false),
  -- Faltante en el pedido (la crea Atención)
  ('fal2', 'crea',            'Crea (le falta algo)',        'atencion',       '{envia}',                                   true),
  ('fal2', 'envia',           'Envía el producto',           'deposito',       '{cerrado}',                                 false),
  -- Cambio (la crea Atención)
  ('cam2', 'crea',            'Crea (quiere cambiar)',       'atencion',       '{cambia}',                                  true),
  ('cam2', 'cambia',          'Cambia, lleva y retira',      'deposito',       '{cerrado}',                                 false),
  -- OCA y envíos normales (salen del Excel; Confirma crea el caso)
  ('oca2', 'confirma',        'Confirma',                    'deposito',       '{avisa}',                                   true),
  ('oca2', 'avisa',           'Avisa',                       'atencion',       '{seguimiento}',                             false),
  ('oca2', 'seguimiento',     'Seguimiento',                 'atencion',       '{reintegro,espera_envio}',                  false),
  ('oca2', 'reintegro',       'Reintegro (link de Drive)',   'administracion', '{cerrado}',                                 false),
  ('oca2', 'espera_envio',    'Espera envío',                'atencion',       '{cerrado}',                                 false),
  -- Fin común
  ('stk2', 'cerrado', 'Cerrado', null, '{}', false),
  ('dev2', 'cerrado', 'Cerrado', null, '{}', false),
  ('fal2', 'cerrado', 'Cerrado', null, '{}', false),
  ('cam2', 'cerrado', 'Cerrado', null, '{}', false),
  ('oca2', 'cerrado', 'Cerrado', null, '{}', false)
on conflict (tipo, paso) do update
  set etiqueta   = excluded.etiqueta,
      rol        = excluded.rol,
      siguientes = excluded.siguientes,
      es_inicio  = excluded.es_inicio;
