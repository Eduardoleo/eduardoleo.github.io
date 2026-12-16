# Tokens de diseño y dirección visual

Guía de referencia para mantener una identidad visual coherente entre el portafolio (`eduardoleon.dev`) y las aplicaciones de demostración que se enlacen desde él (Aves, Boutique, Soporte, CV interactivo V2, BI Lab, DataFlow).

- **Fuente de verdad:** `src/styles/global.css` (bloque "Tokens"). Si este documento y el CSS no coinciden, manda el CSS y este documento se corrige.
- **Aprobada:** 15-12-2026 (Prompt 4.2, dirección visual del laboratorio).

## 1. Dirección visual

**"Vitrina de producto técnico":** moderna, fluida, amigable y profesional.

1. Superficies con profundidad suave (bordes finos y sombras tenues) sobre un fondo neutro. Nada de negro puro dominante.
2. Un único gesto de marca: el degradado **azul → violeta → cian** (`--grad`), usado con moderación.
3. Jerarquía clara y fácil de escanear: título → indicadores → controles → tarjetas → llamada a la acción.
4. Movimiento corto y con propósito: explica cambios de estado (pasar el cursor, pulsar, filtrar), no decora.
5. Inspiración en portafolios tecnológicos actuales **sin copiar** plantillas, marcas, layouts ni identidades ajenas.

**No se hace:**
- estética recargada (brillos múltiples, *glassmorphism* intenso, partículas, cursores personalizados);
- texto de párrafo con degradado;
- animaciones largas, en bucle sobre contenido o que muevan el diseño;
- sacrificar accesibilidad, rendimiento o claridad por un efecto.

## 2. Color

El tema va en `data-theme="light|dark"` sobre `<html>`. Sin JavaScript se respeta `prefers-color-scheme`. Usar **siempre las variables**, nunca los valores hexadecimales en los componentes.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--bg` | `#f4f6f9` | `#161a26` | Fondo de página (oscuro: grafito índigo, suavizado) |
| `--surface` | `#ffffff` | `#1d2232` | Tarjetas, paneles |
| `--soft` | `#e8edf4` | `#262c3f` | Fondos secundarios, áreas de imagen |
| `--ink` | `#12203a` | `#e9ecf5` | Texto principal |
| `--muted` | `#4a5872` | `#a9b1c6` | Texto secundario, bordes de controles |
| `--line` | `#c9d2e0` | `#363d55` | Bordes y separadores (decorativo) |
| `--accent` | `#1d4ed8` | `#98acff` | Enlaces, botón principal, estado activo |
| `--accent-ink` | `#ffffff` | `#161a26` | Texto sobre `--accent` |
| `--accent-soft` | `#dfe7fb` | `#272f50` | Fondos de hover y de selección suave |
| `--signal` | `#8a5300` | `#f2b45c` | Avisos (por ejemplo, "datos ficticios"), estado "demostración" |
| `--danger` | `#b42318` | `#ff8a80` | Errores |
| `--violet` | `#6d28d9` | `#b9a3ff` | Acento secundario (degradado, halos) |
| `--cyan` | `#0e7490` | `#6fdcea` | Acento secundario (degradado, puntos de estado) |
| `--glow-a` / `--glow-b` | violeta / cian al 10 % | violeta 16 % / cian 11 % | Halos radiales decorativos |
| `--grad` | `linear-gradient(115deg, accent 0%, violet 55%, cyan 100%)` | igual | Gesto de marca |

### Contraste verificado (WCAG 2.2)

| Par | Claro | Oscuro |
|---|---|---|
| `--ink` sobre `--bg` | 15,0:1 | 14,7:1 |
| `--muted` sobre `--bg` | 6,6:1 | 8,1:1 |
| `--muted` sobre `--soft` | 6,1:1 | 6,5:1 |
| `--accent` sobre `--bg` | 6,2:1 | 8,0:1 |
| `--accent` sobre `--surface` | 6,7:1 | 7,3:1 |
| `--accent-ink` sobre `--accent` | 6,7:1 | 8,0:1 |
| `--signal` sobre `--bg` | 5,9:1 | 9,5:1 |
| `--danger` sobre `--bg` | 6,1:1 | 7,6:1 |
| `--violet` sobre `--bg` | 6,6:1 | 8,1:1 |
| `--cyan` sobre `--bg` | 4,95:1 | 10,8:1 |

**Reglas:**
- Todo texto ≥ 4,5:1 en ambos temas.
- `--cyan` en tema claro queda justo encima del mínimo: usarlo solo como decoración o en texto grande.
- Al añadir un color nuevo, calcular su contraste en los dos temas antes de usarlo.

## 3. Degradado de marca (`--grad`)

**Se usa en:**
- bordes de paneles destacados: indicadores, llamadas a la acción finales, acceso al laboratorio desde la portada;
- números grandes (indicadores) y el título del laboratorio;
- numeración de pasos;
- el borde que aparece al pasar el cursor sobre una tarjeta.

**Cómo se hace:**
- **Borde degradado:** fondos en capas, `background: linear-gradient(var(--surface), var(--surface)) padding-box, var(--grad) border-box; border: 1.5px solid transparent;`; o un `::before` con máscara cuando el borde solo aparece al pasar el cursor.
- **Texto degradado:** `background: var(--grad); -webkit-background-clip: text; background-clip: text; color: transparent;` con `width: fit-content` si el elemento es de bloque.
- **Siempre** con alternativa en `@media (forced-colors: active)`: `color: CanvasText` y bordes del sistema.

## 4. Tipografía

| Token | Familia | Uso |
|---|---|---|
| `--font-display` | Schibsted Grotesk Variable | Títulos (`h1`–`h3`), marca |
| `--font-body` | Atkinson Hyperlegible Next Variable | Texto, botones, controles |
| `--font-mono` | Atkinson Hyperlegible Mono | Etiquetas técnicas, código, datos |

**Escala:**
- `h1`: `clamp(2.25rem, 1.4rem + 3.6vw, 4rem)`, peso 700, `letter-spacing: -.025em`;
- `h2`: `clamp(1.75rem, 1.3rem + 1.8vw, 2.6rem)`, peso 650;
- `h3`: `1.2rem`, peso 650;
- texto: `1.0625rem/1.65`, con párrafos de ancho máximo `68ch`.

Las fuentes se sirven desde el propio sitio (paquetes `@fontsource`), sin CDN externos.

## 5. Forma, espacio y profundidad

| Token | Valor | Uso |
|---|---|---|
| `--radius-s` | 4px | Controles pequeños, marca |
| `--radius-m` | 10px | Botones, campos |
| `--radius-l` | 16px | Tarjetas, paneles, pasos |
| Píldora | `999px` | Chips de filtro, etiquetas, estados |
| `--wrap` | 72rem | Ancho máximo del contenido |
| `--gutter` | `clamp(1rem, 4vw, 2.5rem)` | Margen lateral |
| `--step` | 1.5rem | Ritmo vertical base |
| `--shadow-1` | Sombra tenue (por tema) | Tarjetas en reposo |
| `--shadow-2` | Elevación con tinte del acento (por tema) | Hover de tarjetas y botones |

**Responsivo:** retículas de 3 → 2 → 1 columnas (puntos de corte habituales: 64rem, 52rem, 42rem). Objetivos táctiles de al menos 44×44 px (botones: 48 px de alto).

## 6. Movimiento

| Token | Valor |
|---|---|
| `--ease` | `cubic-bezier(.22, .7, .2, 1)` |
| `--t-fast` | `.16s`: colores, pulsación |
| `--t-med` | `.28s`: elevación, flechas, subrayados |

**Patrones aprobados:**

| Patrón | Detalle |
|---|---|
| Elevación al pasar el cursor | Botones 1px, tarjetas 3–4px, más `--shadow-2` |
| Pulsación | `scale(.96–.98)` en `:active` |
| Flecha de acción | `<span class="arrow" aria-hidden="true">→</span>` avanza 3px |
| Subrayado de menú | Crece desde la izquierda con `background-size` |
| Entrada escalonada | `opacity` + `translateY(8–14px)`, 0,4–0,6 s, 50–70 ms entre elementos, tope de 6–7 elementos |
| Al filtrar | Reinicio de la entrada en los elementos visibles y pequeño pulso del contador |
| Punto de estado "vivo" | Pulso de 2,6–2,8 s, solo en elementos pequeños |
| Halos del hero | Gradientes radiales con deriva lenta (18–24 s), **sin `filter: blur`** |

**Reglas obligatorias:**
1. Animar solo `transform` y `opacity` (y colores en transiciones cortas). Nunca propiedades que recalculen el diseño (`width`, `height`, `top`, `margin`).
2. Todo desplazamiento o escala va dentro de `@media (prefers-reduced-motion: no-preference)`.
3. La regla global de `reduce` deja transiciones y animaciones en 0 s. **No se debe anular.** Además evita que axe mida colores a medio camino.
4. Nada de revelados al desplazarse con opacidad parcial en el contenido. Si se usan (por ejemplo, `animation-timeline: view()`), solo con `transform`.
5. Los elementos decorativos llevan `aria-hidden="true"`.
6. CLS debe seguir en 0: las animaciones de entrada no cambian el tamaño reservado.

## 7. Componentes de referencia

| Componente | Clases | Dónde verlo |
|---|---|---|
| Botón principal y secundario | `.button`, `.button.ghost` | Todo el sitio |
| Tarjeta de proyecto o paquete | `.project`, `.package` | Portada |
| Tarjeta del catálogo | `.lab-card`, `.lab-visual`, `.lab-status` | `/demos/` |
| Chips de filtro | `.lab-chip`, `.lab-chip-n` (con `aria-pressed`) | `/demos/` |
| Panel de indicadores | `.lab-stats`, `.lab-stat` | `/demos/` |
| Aviso de datos ficticios | `.lab-notice` | `/demos/` |
| Etiqueta del hero con pulso | `.lab-kicker`, `.lab-pulse` | `/demos/` |
| Halo decorativo | `.lab-aurora` (`aria-hidden`) | `/demos/`, portada |
| Llamada final | `.lab-cta`, `.lab-teaser` | `/demos/`, portada |

## 8. Aplicar en las demos y en futuras aplicaciones

Las demos (Aves, Boutique, Soporte, etc.) viven en otros repositorios y otros stacks. Para que se perciban como parte de la misma marca:

1. **Copiar los tokens**, no los componentes: el bloque de variables de las secciones 2, 5 y 6 (los dos temas) en el CSS raíz de la aplicación. Con Tailwind u otro sistema, mapear sus colores a estas variables.
2. **Mismas tipografías**, autoalojadas, con las mismas familias.
3. **Mismo comportamiento de tema:** `data-theme` en `<html>` y respeto de `prefers-color-scheme`.
4. **Distintivo propio permitido:** cada demo puede tener un color de identidad adicional (por ejemplo, verde para Aves), siempre que cumpla el contraste en ambos temas y no reemplace `--accent` en los controles.
5. **Aviso de datos ficticios** visible, con el estilo `--signal`.
6. **Criterios de aceptación visual** de cada fase:
   - axe sin hallazgos en claro y oscuro, en escritorio y móvil, con el movimiento activo y con movimiento reducido;
   - Lighthouse móvil y escritorio sin regresiones (objetivo: 100 en accesibilidad y buenas prácticas, CLS 0);
   - sin desbordamiento horizontal a 360 px;
   - alternativa en `forced-colors` para todo degradado o borde decorativo;
   - CSP sin `unsafe-inline`: nada de `style=""` en el marcado; los estilos dinámicos se asignan por CSSOM (`el.style.prop = …`).

## 9. Cambiar un token

1. Editar `src/styles/global.css` en los **tres** bloques: claro, `[data-theme='dark']` y la media query `prefers-color-scheme: dark`.
2. Recalcular el contraste (sección 2) y actualizar esta tabla.
3. Ejecutar `npm test` (incluye axe) y Lighthouse en `/`, `/demos/` y un caso de estudio.
4. Actualizar `theme-color` en `src/layouts/Layout.astro` si cambia `--bg`.
