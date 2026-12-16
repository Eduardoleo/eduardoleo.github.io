// Laboratorio de soluciones (/demos/): esquema, validación y reglas de presentación.
// Sin dependencias del navegador: lo usan el build (DemoLab.astro) y las pruebas en Node.

/** Estados de una aplicación en el catálogo (lista cerrada). */
export const STATUSES = ['disponible', 'en-desarrollo', 'proximamente', 'mantenimiento', 'no-disponible', 'desconocido'] as const;
export type DemoStatus = (typeof STATUSES)[number];
/** Estado solo de interfaz, mientras el visitante comprueba una demo bajo demanda. Nunca va en el JSON. */
export const UI_CHECKING = 'comprobando' as const;

/** Las 4 áreas comerciales (lista cerrada). Una aplicación puede pertenecer a varias. */
export const AREAS = ['desarrollo-web', 'bases-de-datos', 'analisis-reporteria', 'automatizacion'] as const;
export type DemoArea = (typeof AREAS)[number];

export const FEATURE_STATUSES = ['actual', 'simulada', 'futura'] as const;
export const ELIGIBILITY = ['eligible', 'restricted', 'not-eligible'] as const;
export const DEMO_MODES = ['escenarios', 'sin-estado', 'navegador'] as const;

/** Estados que el filtro ofrece al visitante (el resto solo aparece si algún dato los usa). */
export const FILTER_STATUSES: DemoStatus[] = ['disponible', 'en-desarrollo', 'proximamente'];

type I18n = { es: string; en: string };
export interface Demo {
  id: string;
  slug: string;
  projectSlug: string | null;
  order: number;
  name: I18n;
  kind: I18n;
  description: I18n;
  areas: DemoArea[];
  technologies: string[];
  features: ({ status: (typeof FEATURE_STATUSES)[number] } & I18n)[];
  status: DemoStatus;
  version: string | null;
  image: string | null;
  imageAlt: I18n | null;
  caseStudyUrl: I18n | null;
  repositoryUrl: string | null;
  demoUrl: string | null;
  healthUrl: string | null;
  commercialEligibility: (typeof ELIGIBILITY)[number];
  demoMode: (typeof DEMO_MODES)[number];
  group: boolean;
}

/** Datos mínimos de projects.json que se usan para validar la relación entre las dos fuentes. */
export interface ProjectRef {
  slug: string;
  case: boolean;
  repo?: string | null;
  screenshots?: { file: string }[];
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const text = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
const i18n = (v: unknown) => !!v && typeof v === 'object' && text((v as I18n).es) && text((v as I18n).en);
const has = <T extends readonly string[]>(list: T, v: unknown): v is T[number] => typeof v === 'string' && (list as readonly string[]).includes(v);

/** URL https absoluta, sin credenciales ni puerto, y nunca hacia hosts de ejemplo o locales. */
export function isSafeUrl(v: unknown): boolean {
  if (typeof v !== 'string') return false;
  let u: URL;
  try { u = new URL(v); } catch { return false; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || /^[\d.]+$/.test(host) || host.includes(':')) return false;
  if (/(^|\.)example\.(com|org|net)$/.test(host) || /\.(test|invalid|example|local)$/.test(host)) return false;
  return true;
}

/**
 * Valida el catálogo. Devuelve la lista de errores (vacía = válido).
 * Reglas de honestidad: sin demoUrl si el estado no es "disponible", healthUrl solo con demoUrl,
 * imagen solo si es una captura real declarada en projects.json, enlaces coherentes con projects.json.
 */
export function validateDemos(data: any, projects: ProjectRef[] = []): string[] {
  const errors: string[] = [];
  const list = data?.demos;
  if (!Array.isArray(list) || list.length === 0) return ['demos: debe ser una lista no vacía'];
  const ids = new Set<string>();
  const orders = new Set<number>();
  for (const [i, d] of list.entries()) {
    const at = `demos[${i}]${d && text(d.id) ? ` (${d.id})` : ''}`;
    if (!d || typeof d !== 'object') { errors.push(`${at}: no es un objeto`); continue; }
    if (!text(d.id) || !SLUG.test(d.id)) errors.push(`${at}: id inválido`);
    else if (ids.has(d.id)) errors.push(`${at}: id repetido`);
    else ids.add(d.id);
    if (!text(d.slug) || !SLUG.test(d.slug)) errors.push(`${at}: slug inválido`);
    if (!Number.isInteger(d.order) || d.order < 1) errors.push(`${at}: order debe ser un entero ≥ 1`);
    else if (orders.has(d.order)) errors.push(`${at}: order repetido`);
    else orders.add(d.order);
    for (const k of ['name', 'kind', 'description'] as const) if (!i18n(d[k])) errors.push(`${at}: ${k} necesita textos es y en`);
    if (!has(STATUSES, d.status)) errors.push(`${at}: estado no permitido "${d.status}"`);
    if (!Array.isArray(d.areas) || d.areas.length === 0) errors.push(`${at}: necesita al menos un área`);
    else {
      for (const a of d.areas) if (!has(AREAS, a)) errors.push(`${at}: área no permitida "${a}"`);
      if (new Set(d.areas).size !== d.areas.length) errors.push(`${at}: áreas repetidas`);
    }
    if (!Array.isArray(d.technologies) || d.technologies.length === 0 || !d.technologies.every(text)) errors.push(`${at}: technologies inválidas`);
    if (!Array.isArray(d.features) || d.features.length === 0) errors.push(`${at}: necesita funcionalidades`);
    else for (const [j, f] of d.features.entries()) {
      if (!has(FEATURE_STATUSES, f?.status)) errors.push(`${at}: features[${j}] con estado no permitido`);
      if (!i18n(f)) errors.push(`${at}: features[${j}] necesita textos es y en`);
    }
    if (d.version !== null && !(text(d.version) && /^\d+\.\d+\.\d+$/.test(d.version))) errors.push(`${at}: version debe ser null o x.y.z`);
    if (!has(ELIGIBILITY, d.commercialEligibility)) errors.push(`${at}: commercialEligibility no permitido`);
    if (!has(DEMO_MODES, d.demoMode)) errors.push(`${at}: demoMode no permitido`);
    if (typeof d.group !== 'boolean') errors.push(`${at}: group debe ser true o false`);
    if (d.group === true && d.commercialEligibility === 'eligible') errors.push(`${at}: un proyecto grupal no puede marcarse como comercializable`);

    // Demo y salud: solo URLs reales y coherentes con el estado.
    if (d.demoUrl !== null && !isSafeUrl(d.demoUrl)) errors.push(`${at}: demoUrl debe ser null o una URL https real`);
    if (d.healthUrl !== null && !isSafeUrl(d.healthUrl)) errors.push(`${at}: healthUrl debe ser null o una URL https real`);
    if (d.demoUrl !== null && d.status !== 'disponible') errors.push(`${at}: demoUrl solo se permite con el estado "disponible"`);
    if (d.status === 'disponible' && d.demoUrl === null) errors.push(`${at}: el estado "disponible" exige una demoUrl real`);
    if (d.healthUrl !== null && d.demoUrl === null) errors.push(`${at}: healthUrl exige una demoUrl`);
    if (d.healthUrl !== null && d.demoUrl !== null && isSafeUrl(d.healthUrl) && isSafeUrl(d.demoUrl) && new URL(d.healthUrl).origin !== new URL(d.demoUrl).origin)
      errors.push(`${at}: healthUrl debe estar en el mismo origen que demoUrl`);

    // Relación con projects.json.
    const p = d.projectSlug === null ? null : projects.find((x) => x.slug === d.projectSlug);
    if (d.projectSlug !== null && !p) errors.push(`${at}: projectSlug "${d.projectSlug}" no existe en projects.json`);
    if (d.caseStudyUrl !== null) {
      const ok = p?.case && d.caseStudyUrl?.es === `/proyectos/${p.slug}/` && d.caseStudyUrl?.en === `/en/projects/${p.slug}/`;
      if (!ok) errors.push(`${at}: caseStudyUrl debe apuntar al caso existente de su projectSlug`);
    }
    if (d.repositoryUrl !== null) {
      if (!isSafeUrl(d.repositoryUrl) || !/^https:\/\/github\.com\/Eduardoleo\/[\w.-]+$/.test(d.repositoryUrl)) errors.push(`${at}: repositoryUrl debe ser un repo público de github.com/Eduardoleo`);
      else if (!p || p.repo !== d.repositoryUrl) errors.push(`${at}: repositoryUrl no coincide con el repo de projects.json`);
    }
    if (d.image !== null) {
      if (!p || !p.screenshots?.some((s) => s.file === d.image)) errors.push(`${at}: image debe ser una captura real declarada en projects.json`);
      if (!i18n(d.imageAlt)) errors.push(`${at}: image necesita imageAlt es y en`);
    } else if (d.imageAlt !== null) errors.push(`${at}: imageAlt sin image`);
  }
  return errors;
}

/** Qué acciones muestra una tarjeta. Una demo inexistente nunca genera un enlace ni una comprobación. */
export function demoActions(d: Pick<Demo, 'status' | 'demoUrl' | 'healthUrl' | 'caseStudyUrl' | 'repositoryUrl' | 'commercialEligibility'>) {
  const live = d.status === 'disponible' && d.demoUrl !== null && isSafeUrl(d.demoUrl);
  return {
    tryDemo: live,
    checkHealth: live && d.healthUrl !== null && isSafeUrl(d.healthUrl),
    caseStudy: d.caseStudyUrl !== null,
    repository: d.repositoryUrl !== null,
    requestSimilar: d.commercialEligibility === 'eligible',
  };
}

/** Indicadores del encabezado, calculados a partir del catálogo (nunca escritos a mano). */
export function labStats(list: Pick<Demo, 'status' | 'areas' | 'technologies'>[]) {
  return {
    total: list.length,
    available: list.filter((d) => d.status === 'disponible').length,
    inDevelopment: list.filter((d) => d.status === 'en-desarrollo').length,
    comingSoon: list.filter((d) => d.status === 'proximamente').length,
    areas: new Set(list.flatMap((d) => d.areas)).size,
    technologies: new Set(list.flatMap((d) => d.technologies)).size,
  };
}

/** Cuántas aplicaciones cumplen un filtro (área y estado; 'todas' = sin filtro). */
export function countMatches(list: Pick<Demo, 'status' | 'areas'>[], area: DemoArea | 'todas', status: DemoStatus | 'todos') {
  return list.filter((d) => (area === 'todas' || d.areas.includes(area)) && (status === 'todos' || d.status === status)).length;
}
