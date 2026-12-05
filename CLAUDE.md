# Gestión BEK — plataforma de casos (React)

Reescritura en React de Gestión BEK, la app interna de BEK para seguir los casos de pedidos de Skinko (SK), SkinFree (SF) y Celimax (CX). Se despliega en **Vercel** desde este repo (`comercial232/Pedidos_skin`). Los datos viven en **Supabase**. Hoy hay otra versión vieja de la app (un solo `index.html` en Cloudflare) usando la **misma base**: no hay que romperla.

Hablar con el equipo en español rioplatense, sin usar "che".

## Requisitos del pedido

1. **React** (Vite + TypeScript).
2. **Patrón MVC** y buenas prácticas:
   - `src/models/`: tipos, cliente de Supabase, repositorios (acceso a datos) y reglas de negocio (flujos y permisos). Nada de React acá.
   - `src/controllers/`: hooks y contextos que orquestan (auth, casos, ventas). Llaman a los modelos, nunca a Supabase directo.
   - `src/views/`: componentes y pantallas. Solo muestran y llaman a controladores.
   - `src/config/`: variables de entorno.
3. **Lógica de base separada de la lógica de plataforma**: toda escritura de casos pasa por funciones SQL (`supabase/migrations/`), que vuelven a controlar los permisos en el servidor. La app no debe poder saltearse un paso aunque alguien toque el código del navegador.
4. **Sistema de roles y permisos** según los flujos de abajo.

## Supabase

- URL: `https://poxvkzbqghhlbhoqtpvc.supabase.co` (proyecto bek-cx)
- Clave publishable: `sb_publishable_Dl_Ojx9bkZv5SaF1LIONFg_LEDJMvff` (puede ir en el código del navegador).
- La clave `secret` / `service_role` **nunca** va en el repo.
- Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (ver `.env.example`).
- Todo SQL nuevo tiene que poder correrse dos veces (`create ... if not exists`, `create or replace`, `on conflict do update`) y ser **aditivo**: no cambiar las tablas ni las reglas RLS existentes mientras la app vieja siga en uso.

### Tablas existentes

**registros**: todos los casos en una tabla. `id uuid`, `tipo text`, `data jsonb`, `updated_by text`, `created_at`, `updated_at`. Índices por tipo, updated_at y `data->>'ped'`.
Tipos que ya usa la app vieja: `fal` faltantes, `cam` cambios, `dev` devoluciones, `ree` reenvíos, `rei` reintegros, `lnk` links de pago, `con` contracargos, `oca` casos OCA, `cns` consultas, `dep` órdenes pendientes, `com` comentarios, `pdd` datos de envío, `cfg` configuración.
Campos habituales en `data`: `ped` (pedido), `est` (estado), `monto`, `mail`, `hist` (historial), `quien`.

**ventas**: un pedido por fila, se carga desde el Excel «Base unificada pedidos y logisticas». `ped` número (clave, SK-46060 → 46060), `marca` (SK/SF/CX), `fecha`, `cliente`, `mail`, `tel`, `logi` (OCA, Entregar, Rapilog, Envío Nube…), `segui`, `estado`, `data jsonb` (dirección, productos con SKU, pago…), `buscar` (texto en minúscula para el buscador, índice trigram), `enviado bool`, `atendido bool`, `marcas jsonb`, `pend bool` (sigue sin entregar), `fprio` (desde cuándo cuenta la demora), `updated_at`.

**perfiles**: `email` (clave), `rol` (Atención, Depósito, Administración, E-commerce o Comercial), `nombre`, `activo bool`, `vistas text[]`, `es_admin bool`. La contraseña está en Supabase Auth. Para entrar hace falta usuario en Auth y fila activa en perfiles.

### Funciones existentes que se pueden reutilizar

`bek_es_usuario()`, `bek_es_admin()`, `bek_usuarios()` (lista, solo admin), `bek_usuario_guardar(…)`, `bek_usuario_quitar(mail)`, `bek_venta_marca(ped, campo, valor, quién)`. Edge Functions: `bek-mails` (mails a clientas) y `bek-usuarios` (crear usuario o cambiar contraseña; solo admin). RLS actual: registros y ventas, leer/escribir si `bek_es_usuario()`; el público no ve nada.

Antes de usar la firma exacta de una función existente, verificarla en Supabase (SQL Editor: `select pg_get_function_identity_arguments('public.bek_usuario_guardar'::regproc);`).

## Roles

| Rol en perfiles | Rol en la app | Qué puede hacer |
|---|---|---|
| Depósito | deposito | Los pasos verdes |
| Atención | atencion | Los pasos violetas |
| Administración | administracion | Los pasos naranjas (reintegros) |
| cualquiera con `es_admin = true` | admin | Todo, más ver y gestionar usuarios |

E-commerce y Comercial **no tienen rol propio**: entran con usuario admin.

## Flujos (fuente: captura de la jefa)

El paso en el que está un caso lo **hace** el rol de ese paso, y al hacerlo lo pasa a uno de los siguientes. «Cerrado» es el final. Los grises son fin o grupo de espera.

**OCA (urgente) y envíos normales** — salen del Excel (ventas con `pend = true`; OCA primero, marcados como urgentes). Secciones aparte.
1. Confirma (Depósito) — estilo Tinder: una tarjeta por pedido, confirmar o saltear.
2. Avisa (Atención) — copia el mensaje para la clienta.
3. Seguimiento (Atención) — hasta que responda → Reintegro o Espera envío.
4. Reintegro (Administración) — link de Drive del comprobante → Cerrado.
5. Espera envío (grupo aparte) → Cerrado cuando marcan que llegó (lo marca Atención; confirmar con el equipo).

**Falta de stock** — la crea Depósito.
1. Crea (Depósito) — sin stock.
2. Avisa (Atención) — da 3 opciones: Reintegro, Envía otro o Espera stock.
3. Reintegro (Administración) — de ese producto → Cerrado.
4. Envía otro (Depósito) — cambio de producto → Cerrado.
5. Espera stock (Depósito) — envía al reponer → Avisa con link de seguimiento (Atención) → Cerrado.

**Devolución** — la crea Atención. Crea (total o parcial) → Retira en el domicilio (Depósito) → Reintegro con link de Drive (Administración) → Cerrado.

**Faltante en el pedido** — lo crea Atención. Crea (le falta algo) → Envía el producto (Depósito) → Cerrado.

**Cambio** — lo crea Atención. Crea (quiere cambiar) → Cambia, lleva y retira (Depósito) → Cerrado.

Colores: Depósito verde `#0b5345`-ish, Atención violeta, Administración naranja oscuro, fin/espera gris oscuro. Tema oscuro.

### Cómo guardarlo sin romper la app vieja

- Guardar los casos nuevos en `registros`, con `data.paso` (paso actual), `data.flujo = 'v2'` y `data.hist` (lista de `{paso, a, quien, cuando, nota}`). La app nueva solo lee casos con `data->>'paso'` no nulo.
- Tipos sugeridos: `oca` (OCA/envíos), `stk` (falta de stock, tipo nuevo), `dev` (devolución), `fal` (faltante en el pedido), `cam` (cambio). Dejar el mapeo en un solo archivo.
- Tabla nueva `bek_flujo (tipo, paso, etiqueta, rol, siguientes text[], es_inicio)` con los flujos, y funciones `security definer`:
  - `bek_caso_crear(p_tipo, p_data)`: controla que el rol pueda crear ese tipo, evita duplicar un caso abierto del mismo tipo y pedido, y deja el caso en el paso siguiente al de inicio.
  - `bek_caso_avanzar(p_id, p_destino, p_nota, p_extra)`: bloquea la fila, controla que el destino sea un siguiente válido y que el rol del usuario sea el del paso actual (o admin), y agrega al historial.
- Más adelante, cuando se apague la app vieja, ajustar RLS para que `registros` solo se escriba por esas funciones (dejarlo como migración aparte, sin correr).

## Pantallas

- Entrar (mail y contraseña; si no tiene fila activa en perfiles, sacarlo con aviso).
- Mi bandeja: los casos cuyo paso actual le toca a mi rol.
- Un tablero por flujo: el diagrama de pasos con cantidad de casos en cada uno, y la lista. Al abrir un caso: datos, historial y un botón por cada paso siguiente que el usuario puede hacer (si no puede, mostrar qué rol lo hace).
- Confirmar del Excel (Depósito y admin): estilo Tinder.
- Ventas: buscador sobre `ventas.buscar` (solo lectura).
- Usuarios (solo admin): lista con `bek_usuarios()`.

## Despliegue en Vercel

- `vercel.json` con rewrite de todo a `/index.html` (SPA).
- En Vercel › Add New › Project › importar `Pedidos_skin` › Framework Vite › cargar las dos variables `VITE_…` › Deploy.
- En Supabase › Authentication › URL Configuration, agregar la URL de Vercel en Site URL / Redirect URLs.

## Comandos

- `npm install`, `npm run dev`, `npm run build` (tiene que pasar sin errores de tipos antes de cada commit).
