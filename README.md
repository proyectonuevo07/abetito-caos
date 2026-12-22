# 🎄 Pícale al Regalo

> Tu arbolito de Navidad 3D, customizable, compartible y caótico. Ármalo a tu estilo, mándale el link a tus amigos y deja que te llenen el árbol de regalos con mensajes secretos en tiempo real.

> **¿Aún no deciden el nombre?** Todo lo visible de la marca sale de `src/lib/brand.ts` (`BRAND` y `BRAND_TAGLINE`). Cambia esas dos líneas y listo (el `<title>` de la página también se actualiza solo).

---

## ✨ ¿Qué trae?

- **Árbol 3D interactivo** (Three.js): arrástralo para girar, haz zoom, gíralo solito si quieres. Capas redondeadas tipo campana con acabado plástico/porcelana satinado (brillo, motitas de flocking y copete dorado), tronco corto y base circular tipo podio.
- **Estética pastel minimalista**: fondo crema/salvia, tipografía serif (Fraunces), glass suave y animaciones ligeras; optimizado para celular.
- **Personalización de sobra**, todo en vivo:
  - 6 formas: clásico, esbelto, nube, voxel, neón y minimal.
  - 14 paletas (incluidas menta, durazno, arcoíris y alien).
  - 7 copetes geométricos 3D (sin emojis): estrella, estrella neón, corona, corazón, esfera, punta o ninguno.
  - Adornos que se apoyan sobre la superficie del árbol: esferas con cascabel, estrellas, copos de nieve o surtido (sin luces falsas: las luces son aparte), con densidad ajustable.
  - **Acabado del árbol, adornos y regalos**: mate, brillante, metálico o cerámica.
  - Luces en espiral o puntos, 7 combinaciones de color y 4 animaciones: fijas, parpadeo, secuencial (se prenden una por una siguiendo la espiral) o aleatorio.
  - **Base del árbol** a elegir: nieve con escarcha, pasto con matitas, tapete con flecos, madera, hielo, arena, terrazo, galaxia o ninguna.
  - 12 fondos (4 pasteles claros + 8 ambientados), nieve ajustable y partículas con estilo propio: luciérnagas, confeti (rectangulitos y circulitos de colores) o burbujas redondas translúcidas, cada una con su **deslizador de densidad** para que no tapen el árbol.
  - Música ambiental generada con Web Audio (navideña o lofi) + efectos de sonido.
  - Auto-rotación, girar sin parar y 10 presets con "🎲 Sorpréndeme".
- **Portada simple**: solo "crea tu árbol", ejemplos de estilos en un clic (se abren directo en el editor) y "Mis árboles".
- **"Ahora haz el tuyo"**: después de dejar un regalo aparece un botón para crear tu propio árbol con su link real y su código; el dueño también tiene acceso directo para hacer otro.
- **Regalos con autor visible**: todos ven **quién** dejó cada regalo (el nombre va sobre el regalo en el 3D), pero **el mensaje es secreto** hasta el 25 de diciembre. Nadie los abre antes, ni el dueño.
- **Dos links al crear tu árbol**: uno para compartir con tus amigos (dejan regalos) y otro para ti como dueño (entras a verlo y el día 25 abres los regalos). Con el link de dueño no aparece la opción de dejar regalo: nada más ves tu árbol y cuántos regalos tienes.
- **6 tipos de regalo**: normal, carta 💌, musical 🎵 (con cancioncita), dorado ✨ (legendario), bomba 💣 (explota en confeti) y carbón 🪨 (para los que se portaron mal).
- **Cada regalo tiene su propio diseño 3D** (sin emojis, pura geometría): cajas con papel estampado (puntitos, rayas o rombos), tapa y moño grande; cartas con sobre, sello y corazón flotante; regalos musicales con notas vivas; dorados con chispas que giran; bombas rojas con mecha chispeante; y carbón con brasitas encendidas.
- **Regalos que caen solitos**: cuando alguien deja un regalo nuevo, cae desde arriba, rebota con una ondita y un destello y se acomoda en la orilla de la base, bien afuera de la copa del árbol (nunca los tapan las capas, ni en voxel); si llegan varios seguidos caen escalonados, y los que ya estaban se quedan quietos. Con muchos regalos se van apilando en niveles, como pirámide, alrededor del borde.
- **Tiempo real de verdad**: los regalos aparecen y desaparecen en vivo para todos (Supabase Realtime) y las reacciones con emoji (🔥😂❤️😱👏🎄) flotan en pantalla para todos.
- **Modo caos 🎲**: cada pocos segundos pasa algo raro (disco, terremoto, ventisca, gigante, enano, giro, arcoíris, alien, confeti).
- **Panel del dueño** (con tu código secreto): editar diseño, ver los nombres y mensajes de los regalos (el 25), moderar/borrar regalos y recuperar tu árbol desde otro dispositivo.
- **Postal PNG** 1080×1350 lista para presumir en redes: solo el árbol (con regalitos si aún no tienes) y arriba "El árbol de tu nombre".
- **Historia para Instagram (9:16)**: desde **Compartir** (en el árbol o en la barra de dueño) generas tu historia con el árbol y arriba "El árbol de tu nombre", sin link ni textos de más:
  - La foto se toma sola en su mejor momento: de frente, con zoom, todas las luces encendidas, el copete quieto y regalitos variados si el árbol aún no tiene.
  - **Imagen PNG 1080×1920**.
  - **Video loop de ~7 s (720×1280, MP4/WebM)**: el árbol gira despacio hacia un lado y regresa al mismo punto (boomerang), así el final coincide con el inicio y se repite sin cortes durante toda la historia; tú le pones la música en Instagram. En celular se abre el menú de compartir del sistema; en compu se descarga el archivo.
- **Huevos de pascua** 🥚 (sin spoilers… bueno, sí: intenta tocar el árbol varias veces seguidas y prueba el código Konami ↑↑↓↓←→←→BA con el teclado).
- **Funciona sin Supabase** en "modo demo local" (todo se guarda en tu navegador) para que pruebes la app antes de configurar nada.

---

## 🚀 Empezar en tu compu

Requisitos: **Node 20+** (probado con Node 22/26) y npm.

```bash
cd abetito-caos
npm install
npm run dev
```

Abre `http://localhost:5173`. Si no hay credenciales de Supabase, verás el letrero **🟡 Modo demo local**: todo funciona, pero los árboles solo existen en ese navegador (el "tiempo real" funciona entre pestañas de la misma compu).

Otros comandos:

```bash
npm run build     # revisa TypeScript y genera dist/
npm run preview   # sirve dist/ para probar el build
```

---

## 🗄️ Conectar Supabase (para que el link sea real)

Puedes usar un proyecto nuevo o uno que ya tengas.

### 1. Crea el proyecto (si es nuevo)

1. Entra a [supabase.com](https://supabase.com) → **New project**.
2. Ponle nombre, contraseña de base de datos y región (la más cercana, por ejemplo `us-east-1` o `us-west-1`).
3. Espera a que termine de provisionar.

### 2. Ejecuta el esquema

1. En el panel de tu proyecto: **SQL Editor → New query**.
2. Abre el archivo [`supabase/schema.sql`](supabase/schema.sql), copia **todo** y pégalo.
3. Dale **Run**. Debe terminar sin errores (verás `Success. No rows returned` o similar).
4. Eso crea:
   - Tablas `trees` y `gifts` (lectura pública, sin secretos).
   - Tablas privadas `tree_secrets` y `gift_secrets` (sin acceso directo para nadie; solo se leen a través de funciones).
   - Funciones RPC: `create_tree`, `get_tree_by_code`, `update_tree`, `add_gift`, `open_gift`, `delete_gift`.
   - RLS, permisos, límites anti-spam y Realtime para `gifts` (INSERT/UPDATE/DELETE).

> El script es **idempotente**: lo puedes volver a correr si algún día actualizas el archivo.

### 3. Saca tus llaves

En Supabase: **Project Settings → API** (o el botón **Connect**). Copia:

- **Project URL** → `VITE_SUPABASE_URL` (ej. `https://abcdefgh.supabase.co`, sin `/rest/v1/` al final)
- **anon public key** → `VITE_SUPABASE_ANON_KEY`. Si tu panel ya muestra las llaves nuevas, usa la **publishable key** (`sb_publishable_...`): es la equivalente pública y funciona igual.

⚠️ **Nunca uses la `service_role` key en el frontend.** La app solo necesita la `anon public key`; con el esquema tal cual, la anon no puede leer los secretos ni escribir directo en las tablas.

### 4. Crea `.env.local`

Copia `.env.example` a `.env.local` (en la raíz del proyecto) y llena los dos valores:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...tu_anon_key...
```

Reinicia `npm run dev`. El letrero amarillo de "Modo demo local" debe desaparecer y ya puedes crear un árbol real, compartir el link y dejar regalos desde otro dispositivo.

> `.env.local` está en `.gitignore`: no se sube a GitHub.

---

## ☁️ Publicar en GitHub Pages

La app ya está lista para Pages:

- `vite.config.ts` usa `base: './'` → funciona en `https://tu-usuario.github.io/tu-repo/` sin tocar nada.
- Las rutas usan `HashRouter` (`https://tu-usuario.github.io/tu-repo/#/t/slug`) → no hace falta configuración rara de redirecciones.
- El workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) construye y publica en cada push a `main`.

### Pasos

1. **Sube el proyecto a GitHub** (rama `main`).
   - Si tienes Git instalado: `git init`, `git add .`, `git commit -m "Pícale al Regalo"`, `git branch -M main`, `git remote add origin https://github.com/TU-USUARIO/TU-REPO.git`, `git push -u origin main`.
   - Si no tienes Git, en GitHub puedes crear el repo y usar **Add file → Upload files** (sube la carpeta del proyecto **sin** `node_modules/` ni `dist/`; el archivo `.github/workflows/deploy.yml` también debe quedar en el repo). Más fácil: instala Git con `winget install Git.Git` (y opcionalmente `winget install GitHub.cli`).
2. En el repo: **Settings → Secrets and variables → Actions → New repository secret**, y agrega:
   - `VITE_SUPABASE_URL` = tu Project URL
   - `VITE_SUPABASE_ANON_KEY` = tu anon public key
   > Si te saltas este paso, la página se publica pero en modo demo local (sin compartir entre dispositivos).
3. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Haz push a `main` (o corre el workflow a mano en la pestaña **Actions**). Cuando termine el job "Deploy a GitHub Pages", tu link queda como:
   `https://TU-USUARIO.github.io/TU-REPO/`
5. Manda ese link a tus amigos. Listo. 🎁

---

## 🔐 Cómo está armado por dentro (y por qué es seguro)

| Tabla | Quién la lee | Qué guarda |
| --- | --- | --- |
| `trees` | Público (anon) | Diseño, título, mensaje, fecha de apertura, contador de regalos |
| `gifts` | Público (anon) + Realtime | Autor, tipo de regalo, colores, canción, fechas (`opened_at`) |
| `tree_secrets` | Nadie directo; solo RPCs `security definer` | Código de dueño |
| `gift_secrets` | Nadie directo; solo RPC `open_gift` | Mensaje secreto del regalo |

- Las escrituras **no** se hacen directo a las tablas: todo pasa por funciones RPC (`security definer`) que validan límites, dueño y fecha de apertura.
- `open_gift` solo devuelve el mensaje si ya pasó `open_at` **o** si traes el código de dueño.
- Realtime escucha solo `gifts` (los cambios de `opened_at` también se reflejan en vivo). Las reacciones viajan por **Broadcast** (`reactions:<slug>`), sin tablas ni costo extra.
- Límites: 150 regalos por árbol, 12 regalos por 20 segundos por árbol, nombre ≤ 24 caracteres, mensaje ≤ 600, título ≤ 40, mensaje del árbol ≤ 200.
- ¿Perdiste tu código? Queda en el `localStorage` del navegador donde creaste el árbol (y en "Mis árboles" del inicio). En otro dispositivo entra con **"Abrir con mi código"**. Sin código no hay recuperación (es a propósito).

---

## 🗂️ Estructura del proyecto

```text
abetito-caos/
├─ index.html
├─ package.json
├─ vite.config.ts
├─ .env.example
├─ supabase/
│  └─ schema.sql              # tablas + RLS + RPCs + Realtime
├─ .github/workflows/
│  └─ deploy.yml              # build + deploy a GitHub Pages
├─ public/
│  └─ favicon.svg
└─ src/
   ├─ main.tsx / App.tsx      # router (HashRouter)
   ├─ styles.css              # todos los estilos
   ├─ lib/
   │  ├─ brand.ts             # 👈 nombre y eslogan (para renombrar)
   │  ├─ types.ts             # tipos compartidos + interfaz Backend
   │  ├─ presets.ts           # opciones, paletas, presets y helpers
   │  ├─ random.ts            # RNG determinista + slugs/códigos
   │  ├─ backend.ts           # elige Supabase o modo demo local
   │  ├─ supabaseBackend.ts
   │  ├─ localBackend.ts
   │  ├─ audio.ts             # música y SFX con Web Audio (sin assets)
   │  ├─ confetti.ts          # motor de confeti geométrico en canvas 2D
   │  ├─ poster.ts            # postal PNG + historia 9:16 (imagen y video loop)
   │  ├─ code.ts / bus.ts / errors.ts / clipboard.ts
   ├─ components/
   │  ├─ scene/               # TreeScene, Tree, Ornaments, Lights, Topper,
   │  │                       # GiftsPile, Ambient, shapes, geometry, textures
   │  ├─ GiftForm.tsx / GiftCard.tsx / Modal.tsx / Brand.tsx / Toaster.tsx
   └─ pages/
      ├─ Home.tsx             # landing con árbol demo en vivo
      ├─ Create.tsx           # editor (crear y editar)
      └─ TreeView.tsx         # página pública del árbol
```

---

## 🧪 Detalles que conviene saber

- **Modo demo local**: sin `.env.local`, los datos viven en `localStorage` (`ac_local_db_v1`) y el tiempo real usa `BroadcastChannel` entre pestañas. Ideal para probar el diseño; no sirve para compartir con otros.
- **Tu código de dueño**: se guarda en `localStorage` (`ac_owner_<slug>`). Si borras datos del navegador, lo pierdes; apúntalo.
- **Regalos ya abiertos**: al abrir un regalo se marca `opened_at`. Antes de la fecha de apertura, solo quien lo abrió ve su mensaje (y el dueño con su código); los demás ven que ya está abierto, pero el mensaje sigue guardado. Cuando llega el día de apertura, los mensajes de los regalos ya abiertos se cargan solos para todos y los demás se pueden abrir con un clic.
- **Sonido**: el navegador no deja sonar audio hasta que haces clic; por eso la música arranca con tu primera interacción (botón 🎵 o cualquier clic).
- **Rendimiento**: si te toca una compu modesta, baja la nieve, los adornos o la densidad de partículas; el canvas limita el DPR a 1.75. El video de historia se graba con `canvas.captureStream()` + `MediaRecorder` en 720×1280 (~30 fps); si tu navegador no soporta grabación de video, la imagen 9:16 siempre está disponible.
- **Si Supabase no responde o hay error de red**, la app te muestra un toast con el motivo (código incorrecto, regalos bloqueados, demasiados regalos seguidos, etc.).

---

## 🧯 Problemas comunes

| Síntoma | Solución |
| --- | --- |
| Sale "🟡 Modo demo local" aunque ya puse mis llaves | Revisa que el archivo se llame `.env.local` (no `.env.local.txt`), que las variables empiecen con `VITE_` y reinicia `npm run dev`. |
| `Could not find the function public.create_tree` | No corriste `supabase/schema.sql` completo, o PostgREST no recargó: espera unos segundos o corre `notify pgrst, 'reload schema';` en el SQL Editor. |
| Los regalos no aparecen en vivo para otros | Confirma que `gifts` esté en la publicación `supabase_realtime` (el script ya lo intenta) y que hayas aplicado el esquema en el mismo proyecto cuyas llaves usas. |
| "Demasiados regalos seguidos" | Es el límite anti-spam: 12 regalos por 20 segundos por árbol. Espera tantito. |
| El link de Pages sale en blanco o sin estilos | Verifica que en **Settings → Pages** el source sea **GitHub Actions** y que el último workflow haya terminado en verde. |
| Las reacciones no se ven entre dispositivos | Revisa que ambos estén viendo el mismo `slug` y que el proyecto Supabase tenga Realtime habilitado (viene activo por defecto). |

---

Hecho con cariño, Three.js y demasiado confeti. 🎁💥

