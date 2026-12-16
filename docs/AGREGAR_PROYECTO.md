# Cómo agregar un proyecto nuevo

Todo el contenido de los proyectos vive en `src/data/projects.json`. No hace falta tocar componentes ni páginas.

1. **Copia** un objeto existente dentro de `"projects"` y cambia:
   - `slug`: identificador para la URL, en minúsculas y con guiones (`mi-proyecto` → `/proyectos/mi-proyecto/` y `/en/projects/mi-proyecto/`).
   - `order`: posición en la portada (1 = primero).
   - `featured`: `true` para destacar la tarjeta.
   - `case`: `true` genera la página del caso de estudio; `false` muestra solo la tarjeta.
   - `year`, `stack` (lista de tecnologías) y `repo` (URL pública o `null`).
2. **Textos en `es` y `en`.** Campos obligatorios si `case` es `true`:
   - `title`, `kind`, `summary`, `problem`, `role`, `solution`
   - `decisions` (lista de `{ "title", "body" }`), `results` y `limits` (listas de frases)

   Campos opcionales:
   - `architecture`: lista de pasos.
   - `finding`: hallazgo, con `{ "title", "items": [{ "label", "body" }] }`.
   - `security`: caso de seguridad, con la misma forma.
   Medios (opcionales; si faltan, la sección "Capturas" no aparece):
   - Archivos en `src/assets/proyectos/<slug>/` (PNG, JPG, WebP o AVIF; el build genera AVIF + WebP con `width`, `height` y `loading="lazy"`).
   - `screenshots`: 2 o 3 objetos `{ "file", "es": { "alt", "caption" }, "en": { "alt", "caption" } }`. El `alt` describe lo que se ve, no solo el título.
   - `video`: animación corta **en mp4 (y opcionalmente webm), sin audio**, en lugar de un GIF. Forma: `{ "mp4", "webm", "poster", "es": { "caption", "description" }, "en": { … } }`. `poster` es una imagen de la misma carpeta y define el ancho y alto. Se muestra silenciado, con controles y sin reproducción automática; `description` es el texto alternativo de lo que pasa en el video.
   - `media_note`: `{ "es", "en" }` opcional, p. ej. para aclarar que los datos son ficticios.
   - Solo datos ficticios en las capturas. Para comprimir, se puede pasar el video por `ffmpeg -i in.mov -an -vf scale=1280:-2 -c:v libx264 -crf 28 -movflags +faststart out.mp4`.
3. **Reglas de contenido** (ver `../CLAUDE.md`):
   - No inventes métricas ni clientes.
   - En trabajos grupales, no nombres a los compañeros.
   - Las limitaciones van al final, en `limits`.
   - Los write-ups de seguridad no deben incluir payloads, IPs ni credenciales.
4. **Verifica:**
   ```powershell
   npm.cmd run build
   npm.cmd test          # Playwright + axe: comprueba automáticamente cada caso nuevo
   ```
5. **Actualiza el CV público** si el proyecto debe aparecer en él (`npm.cmd run assets:cv`; los PDF se copian a `public/cv/` y la vista previa PNG queda en `.local/cv/`; revisa el PNG antes de hacer commit).

## Laboratorio (`src/data/demos.json`)

El laboratorio (`/demos/` y `/en/demos/`) lee **solo** `src/data/demos.json`. `validateDemos` (`src/scripts/demos.ts`) lo valida en el build: si algo no cumple, la compilación se detiene.

- **`status`**, lista cerrada: `disponible`, `en-desarrollo`, `proximamente`, `mantenimiento`, `no-disponible`, `desconocido`. (`comprobando` es solo un estado de la interfaz.)
- **`areas`**: una o varias de `desarrollo-web`, `bases-de-datos`, `analisis-reporteria` y `automatizacion`.
- **`features`**: `{ "status": "actual" | "simulada" | "futura", "es", "en" }`. Se marca `actual` solo lo que existe hoy en la aplicación.
- **`projectSlug`**: enlaza con `projects.json`. De ahí deben coincidir `caseStudyUrl` y `repositoryUrl`. Un proyecto sin caso ni repositorio lleva `null` en ambos (nunca enlaces inventados).
- **`image`**: solo una captura **real** ya declarada en `screenshots` del proyecto, con `imageAlt` ES/EN. Si no la hay, va `null` y la tarjeta muestra un esquema con el aviso "Sin captura publicada todavía".
- **`demoUrl` / `healthUrl`**: siguen en `null` hasta que exista un servicio real, verificado y autorizado.
  - `demoUrl` exige `status: "disponible"`, y al revés.
  - `healthUrl` exige una `demoUrl` del mismo origen.
  - Al activar la primera `healthUrl`, se añade su origen a `connect-src` en `astro.config.mjs` en el mismo cambio.
  - La comprobación solo ocurre cuando el visitante pulsa "Comprobar estado".
- **`commercialEligibility`**: `eligible` muestra "Solicitar una solución similar" (enlace informativo a la calculadora). Los proyectos grupales (`group: true`) no pueden ser `eligible`.
- **Pruebas:** `tests/demos.spec.ts` calcula las cifras esperadas desde el JSON.
