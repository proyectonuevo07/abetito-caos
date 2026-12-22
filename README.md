# ðŸŽ„ Pícale al Regalo

> Tu arbolito de Navidad 3D, customizable, compartible y caÃ³tico. Ãrmalo a tu estilo, mÃ¡ndale el link a tus amigos y deja que te llenen el Ã¡rbol de regalos con mensajes secretos en tiempo real.

> **Â¿AÃºn no deciden el nombre?** Todo lo visible de la marca sale de `src/lib/brand.ts` (`BRAND` y `BRAND_TAGLINE`). Cambia esas dos lÃ­neas y listo (el `<title>` de la pÃ¡gina tambiÃ©n se actualiza solo).

---

## âœ¨ Â¿QuÃ© trae?

- **Ãrbol 3D interactivo** (Three.js): arrÃ¡stralo para girar, haz zoom, gÃ­ralo solito si quieres. Capas redondeadas tipo campana con acabado plÃ¡stico/porcelana satinado (brillo, motitas de flocking y copete dorado), tronco corto y base circular tipo podio.
- **EstÃ©tica pastel minimalista**: fondo crema/salvia, tipografÃ­a serif (Fraunces), glass suave y animaciones ligeras; optimizado para celular.
- **PersonalizaciÃ³n de sobra**, todo en vivo:
  - 6 formas: clÃ¡sico, esbelto, nube, voxel, neÃ³n y minimal.
  - 14 paletas (incluidas menta, durazno, arcoÃ­ris y alien).
  - 7 copetes geomÃ©tricos 3D (sin emojis): estrella, estrella neÃ³n, corona, corazÃ³n, esfera, punta o ninguno.
  - Adornos que se apoyan sobre la superficie del Ã¡rbol: esferas con cascabel, estrellas, copos de nieve, foquitos o surtido, con densidad ajustable y una guirnalda de cuentas doradas con cascabeles.
  - Luces en espiral o puntos, 7 combinaciones de color y 4 animaciones: fijas, parpadeo, secuencial (se prenden una por una siguiendo la espiral) o aleatorio.
  - **Base del Ã¡rbol** a elegir: nieve con escarcha, pasto con matitas, tapete con flecos, madera, hielo o liso.
  - 12 fondos (4 pasteles claros + 8 ambientados), nieve ajustable y partÃ­culas con estilo propio: luciÃ©rnagas, confeti (rectangulitos y circulitos de colores) o burbujas redondas translÃºcidas, cada una con su **deslizador de densidad** para que no tapen el Ã¡rbol.
  - MÃºsica ambiental generada con Web Audio (navideÃ±a o lofi) + efectos de sonido.
  - Auto-rotaciÃ³n, girar sin parar y 10 presets con "ðŸŽ² SorprÃ©ndeme".
- **Portada simple**: solo "crea tu Ã¡rbol", ejemplos de estilos en un clic (se abren directo en el editor) y "Mis Ã¡rboles".
- **"Ahora haz el tuyo"**: despuÃ©s de dejar un regalo aparece un botÃ³n para crear tu propio Ã¡rbol con su link real y su cÃ³digo; el dueÃ±o tambiÃ©n tiene acceso directo para hacer otro.
- **Regalos con autor visible**: todos ven **quiÃ©n** dejÃ³ cada regalo, pero **el mensaje es secreto** hasta la fecha de apertura (por defecto el 25 de diciembre) o hasta que el dueÃ±o lo abra con su cÃ³digo.
- **6 tipos de regalo**: normal, carta ðŸ’Œ, musical ðŸŽµ (con cancioncita), dorado âœ¨ (legendario), bomba ðŸ’£ (explota en confeti) y carbÃ³n ðŸª¨ (para los que se portaron mal).
- **Cada regalo tiene su propio diseÃ±o 3D** (sin emojis, pura geometrÃ­a): cajas con papel estampado (puntitos, rayas o rombos), tapa y moÃ±o grande; cartas con sobre, sello y corazÃ³n flotante; regalos musicales con notas vivas; dorados con chispas que giran; bombas rojas con mecha chispeante; y carbÃ³n con brasitas encendidas.
- **Regalos que caen solitos**: cuando alguien deja un regalo nuevo, cae desde arriba, rebota con una ondita y un destello y se acomoda en la orilla de la base, bien afuera de la copa del Ã¡rbol (nunca los tapan las capas, ni en voxel); si llegan varios seguidos caen escalonados, y los que ya estaban se quedan quietos. Con muchos regalos se van apilando en niveles, como pirÃ¡mide, alrededor del borde.
- **Tiempo real de verdad**: los regalos aparecen y desaparecen en vivo para todos (Supabase Realtime) y las reacciones con emoji (ðŸ”¥ðŸ˜‚â¤ï¸ðŸ˜±ðŸ‘ðŸŽ„) flotan en pantalla para todos.
- **Modo caos ðŸŽ²**: cada pocos segundos pasa algo raro (disco, terremoto, ventisca, gigante, enano, giro, arcoÃ­ris, alien, confeti).
- **Panel del dueÃ±o** (con tu cÃ³digo secreto): editar diseÃ±o, abrir todos los regalos, ver mensajes, moderar/borrar regalos y recuperar tu Ã¡rbol desde otro dispositivo.
- **Postal PNG** 1080Ã—1350 lista para presumir en redes.
- **Historia para Instagram (9:16)**: desde **Compartir** (en el Ã¡rbol o en la barra de dueÃ±o) generas tu historia con el Ã¡rbol, su tÃ­tulo, un mensaje corto y tu link:
  - **Imagen PNG 1080Ã—1920** con el render actual.
  - **Video loop de ~7 s (720Ã—1280, MP4/WebM)**: el Ã¡rbol gira despacio hacia un lado y regresa al mismo punto (boomerang), asÃ­ el final coincide con el inicio y se repite sin cortes durante toda la historia; tÃº le pones la mÃºsica en Instagram. En celular se abre el menÃº de compartir del sistema; en compu se descarga el archivo, y siempre tienes el link listo para copiar.
- **Huevos de pascua** ðŸ¥š (sin spoilersâ€¦ bueno, sÃ­: intenta tocar el Ã¡rbol varias veces seguidas y prueba el cÃ³digo Konami â†‘â†‘â†“â†“â†â†’â†â†’BA con el teclado).
- **Funciona sin Supabase** en "modo demo local" (todo se guarda en tu navegador) para que pruebes la app antes de configurar nada.

---

## ðŸš€ Empezar en tu compu

Requisitos: **Node 20+** (probado con Node 22/26) y npm.

```bash
cd abetito-caos
npm install
npm run dev
```

Abre `http://localhost:5173`. Si no hay credenciales de Supabase, verÃ¡s el letrero **ðŸŸ¡ Modo demo local**: todo funciona, pero los Ã¡rboles solo existen en ese navegador (el "tiempo real" funciona entre pestaÃ±as de la misma compu).

Otros comandos:

```bash
npm run build     # revisa TypeScript y genera dist/
npm run preview   # sirve dist/ para probar el build
```

---

## ðŸ—„ï¸ Conectar Supabase (para que el link sea real)

Puedes usar un proyecto nuevo o uno que ya tengas.

### 1. Crea el proyecto (si es nuevo)

1. Entra a [supabase.com](https://supabase.com) â†’ **New project**.
2. Ponle nombre, contraseÃ±a de base de datos y regiÃ³n (la mÃ¡s cercana, por ejemplo `us-east-1` o `us-west-1`).
3. Espera a que termine de provisionar.

### 2. Ejecuta el esquema

1. En el panel de tu proyecto: **SQL Editor â†’ New query**.
2. Abre el archivo [`supabase/schema.sql`](supabase/schema.sql), copia **todo** y pÃ©galo.
3. Dale **Run**. Debe terminar sin errores (verÃ¡s `Success. No rows returned` o similar).
4. Eso crea:
   - Tablas `trees` y `gifts` (lectura pÃºblica, sin secretos).
   - Tablas privadas `tree_secrets` y `gift_secrets` (sin acceso directo para nadie; solo se leen a travÃ©s de funciones).
   - Funciones RPC: `create_tree`, `get_tree_by_code`, `update_tree`, `add_gift`, `open_gift`, `delete_gift`.
   - RLS, permisos, lÃ­mites anti-spam y Realtime para `gifts` (INSERT/UPDATE/DELETE).

> El script es **idempotente**: lo puedes volver a correr si algÃºn dÃ­a actualizas el archivo.

### 3. Saca tus llaves

En Supabase: **Project Settings â†’ API** (o el botÃ³n **Connect**). Copia:

- **Project URL** â†’ `VITE_SUPABASE_URL` (ej. `https://abcdefgh.supabase.co`, sin `/rest/v1/` al final)
- **anon public key** â†’ `VITE_SUPABASE_ANON_KEY`. Si tu panel ya muestra las llaves nuevas, usa la **publishable key** (`sb_publishable_...`): es la equivalente pÃºblica y funciona igual.

âš ï¸ **Nunca uses la `service_role` key en el frontend.** La app solo necesita la `anon public key`; con el esquema tal cual, la anon no puede leer los secretos ni escribir directo en las tablas.

### 4. Crea `.env.local`

Copia `.env.example` a `.env.local` (en la raÃ­z del proyecto) y llena los dos valores:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...tu_anon_key...
```

Reinicia `npm run dev`. El letrero amarillo de "Modo demo local" debe desaparecer y ya puedes crear un Ã¡rbol real, compartir el link y dejar regalos desde otro dispositivo.

> `.env.local` estÃ¡ en `.gitignore`: no se sube a GitHub.

---

## â˜ï¸ Publicar en GitHub Pages

La app ya estÃ¡ lista para Pages:

- `vite.config.ts` usa `base: './'` â†’ funciona en `https://tu-usuario.github.io/tu-repo/` sin tocar nada.
- Las rutas usan `HashRouter` (`https://tu-usuario.github.io/tu-repo/#/t/slug`) â†’ no hace falta configuraciÃ³n rara de redirecciones.
- El workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) construye y publica en cada push a `main`.

### Pasos

1. **Sube el proyecto a GitHub** (rama `main`).
   - Si tienes Git instalado: `git init`, `git add .`, `git commit -m "Pícale al Regalo"`, `git branch -M main`, `git remote add origin https://github.com/TU-USUARIO/TU-REPO.git`, `git push -u origin main`.
   - Si no tienes Git, en GitHub puedes crear el repo y usar **Add file â†’ Upload files** (sube la carpeta del proyecto **sin** `node_modules/` ni `dist/`; el archivo `.github/workflows/deploy.yml` tambiÃ©n debe quedar en el repo). MÃ¡s fÃ¡cil: instala Git con `winget install Git.Git` (y opcionalmente `winget install GitHub.cli`).
2. En el repo: **Settings â†’ Secrets and variables â†’ Actions â†’ New repository secret**, y agrega:
   - `VITE_SUPABASE_URL` = tu Project URL
   - `VITE_SUPABASE_ANON_KEY` = tu anon public key
   > Si te saltas este paso, la pÃ¡gina se publica pero en modo demo local (sin compartir entre dispositivos).
3. En el repo: **Settings â†’ Pages â†’ Build and deployment â†’ Source: GitHub Actions**.
4. Haz push a `main` (o corre el workflow a mano en la pestaÃ±a **Actions**). Cuando termine el job "Deploy a GitHub Pages", tu link queda como:
   `https://TU-USUARIO.github.io/TU-REPO/`
5. Manda ese link a tus amigos. Listo. ðŸŽ

---

## ðŸ” CÃ³mo estÃ¡ armado por dentro (y por quÃ© es seguro)

| Tabla | QuiÃ©n la lee | QuÃ© guarda |
| --- | --- | --- |
| `trees` | PÃºblico (anon) | DiseÃ±o, tÃ­tulo, mensaje, fecha de apertura, contador de regalos |
| `gifts` | PÃºblico (anon) + Realtime | Autor, tipo de regalo, colores, canciÃ³n, fechas (`opened_at`) |
| `tree_secrets` | Nadie directo; solo RPCs `security definer` | CÃ³digo de dueÃ±o |
| `gift_secrets` | Nadie directo; solo RPC `open_gift` | Mensaje secreto del regalo |

- Las escrituras **no** se hacen directo a las tablas: todo pasa por funciones RPC (`security definer`) que validan lÃ­mites, dueÃ±o y fecha de apertura.
- `open_gift` solo devuelve el mensaje si ya pasÃ³ `open_at` **o** si traes el cÃ³digo de dueÃ±o.
- Realtime escucha solo `gifts` (los cambios de `opened_at` tambiÃ©n se reflejan en vivo). Las reacciones viajan por **Broadcast** (`reactions:<slug>`), sin tablas ni costo extra.
- LÃ­mites: 150 regalos por Ã¡rbol, 12 regalos por 20 segundos por Ã¡rbol, nombre â‰¤ 24 caracteres, mensaje â‰¤ 600, tÃ­tulo â‰¤ 40, mensaje del Ã¡rbol â‰¤ 200.
- Â¿Perdiste tu cÃ³digo? Queda en el `localStorage` del navegador donde creaste el Ã¡rbol (y en "Mis Ã¡rboles" del inicio). En otro dispositivo entra con **"Abrir con mi cÃ³digo"**. Sin cÃ³digo no hay recuperaciÃ³n (es a propÃ³sito).

---

## ðŸ—‚ï¸ Estructura del proyecto

```text
abetito-caos/
â”œâ”€ index.html
â”œâ”€ package.json
â”œâ”€ vite.config.ts
â”œâ”€ .env.example
â”œâ”€ supabase/
â”‚  â””â”€ schema.sql              # tablas + RLS + RPCs + Realtime
â”œâ”€ .github/workflows/
â”‚  â””â”€ deploy.yml              # build + deploy a GitHub Pages
â”œâ”€ public/
â”‚  â””â”€ favicon.svg
â””â”€ src/
   â”œâ”€ main.tsx / App.tsx      # router (HashRouter)
   â”œâ”€ styles.css              # todos los estilos
   â”œâ”€ lib/
   â”‚  â”œâ”€ brand.ts             # ðŸ‘ˆ nombre y eslogan (para renombrar)
   â”‚  â”œâ”€ types.ts             # tipos compartidos + interfaz Backend
   â”‚  â”œâ”€ presets.ts           # opciones, paletas, presets y helpers
   â”‚  â”œâ”€ random.ts            # RNG determinista + slugs/cÃ³digos
   â”‚  â”œâ”€ backend.ts           # elige Supabase o modo demo local
   â”‚  â”œâ”€ supabaseBackend.ts
   â”‚  â”œâ”€ localBackend.ts
   â”‚  â”œâ”€ audio.ts             # mÃºsica y SFX con Web Audio (sin assets)
   â”‚  â”œâ”€ confetti.ts          # motor de confeti geomÃ©trico en canvas 2D
   â”‚  â”œâ”€ poster.ts            # postal PNG + historia 9:16 (imagen y video loop)
   â”‚  â”œâ”€ code.ts / bus.ts / errors.ts / clipboard.ts
   â”œâ”€ components/
   â”‚  â”œâ”€ scene/               # TreeScene, Tree, Ornaments, Lights, Topper,
   â”‚  â”‚                       # GiftsPile, Ambient, shapes, geometry, textures
   â”‚  â”œâ”€ GiftForm.tsx / GiftCard.tsx / Modal.tsx / Brand.tsx / Toaster.tsx
   â””â”€ pages/
      â”œâ”€ Home.tsx             # landing con Ã¡rbol demo en vivo
      â”œâ”€ Create.tsx           # editor (crear y editar)
      â””â”€ TreeView.tsx         # pÃ¡gina pÃºblica del Ã¡rbol
```

---

## ðŸ§ª Detalles que conviene saber

- **Modo demo local**: sin `.env.local`, los datos viven en `localStorage` (`ac_local_db_v1`) y el tiempo real usa `BroadcastChannel` entre pestaÃ±as. Ideal para probar el diseÃ±o; no sirve para compartir con otros.
- **Tu cÃ³digo de dueÃ±o**: se guarda en `localStorage` (`ac_owner_<slug>`). Si borras datos del navegador, lo pierdes; apÃºntalo.
- **Regalos ya abiertos**: al abrir un regalo se marca `opened_at`. Antes de la fecha de apertura, solo quien lo abriÃ³ ve su mensaje (y el dueÃ±o con su cÃ³digo); los demÃ¡s ven que ya estÃ¡ abierto, pero el mensaje sigue guardado. Cuando llega el dÃ­a de apertura, los mensajes de los regalos ya abiertos se cargan solos para todos y los demÃ¡s se pueden abrir con un clic.
- **Sonido**: el navegador no deja sonar audio hasta que haces clic; por eso la mÃºsica arranca con tu primera interacciÃ³n (botÃ³n ðŸŽµ o cualquier clic).
- **Rendimiento**: si te toca una compu modesta, baja la nieve, los adornos o la densidad de partÃ­culas; el canvas limita el DPR a 1.75. El video de historia se graba con `canvas.captureStream()` + `MediaRecorder` en 720Ã—1280 (~30 fps); si tu navegador no soporta grabaciÃ³n de video, la imagen 9:16 siempre estÃ¡ disponible.
- **Si Supabase no responde o hay error de red**, la app te muestra un toast con el motivo (cÃ³digo incorrecto, regalos bloqueados, demasiados regalos seguidos, etc.).

---

## ðŸ§¯ Problemas comunes

| SÃ­ntoma | SoluciÃ³n |
| --- | --- |
| Sale "ðŸŸ¡ Modo demo local" aunque ya puse mis llaves | Revisa que el archivo se llame `.env.local` (no `.env.local.txt`), que las variables empiecen con `VITE_` y reinicia `npm run dev`. |
| `Could not find the function public.create_tree` | No corriste `supabase/schema.sql` completo, o PostgREST no recargÃ³: espera unos segundos o corre `notify pgrst, 'reload schema';` en el SQL Editor. |
| Los regalos no aparecen en vivo para otros | Confirma que `gifts` estÃ© en la publicaciÃ³n `supabase_realtime` (el script ya lo intenta) y que hayas aplicado el esquema en el mismo proyecto cuyas llaves usas. |
| "Demasiados regalos seguidos" | Es el lÃ­mite anti-spam: 12 regalos por 20 segundos por Ã¡rbol. Espera tantito. |
| El link de Pages sale en blanco o sin estilos | Verifica que en **Settings â†’ Pages** el source sea **GitHub Actions** y que el Ãºltimo workflow haya terminado en verde. |
| Las reacciones no se ven entre dispositivos | Revisa que ambos estÃ©n viendo el mismo `slug` y que el proyecto Supabase tenga Realtime habilitado (viene activo por defecto). |

---

Hecho con cariÃ±o, Three.js y demasiado confeti. ðŸŽðŸ’¥

