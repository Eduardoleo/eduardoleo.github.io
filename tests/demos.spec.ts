// Laboratorio de soluciones (/demos/ y /en/demos/), Prompt 4.2.
// Las cifras esperadas se calculan desde src/data/demos.json: si cambia el catálogo, las pruebas siguen siendo exactas.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import catalog from '../src/data/demos.json' with { type: 'json' };
import projects from '../src/data/projects.json' with { type: 'json' };
import { SITE_URL } from '../site.config.mjs';
import { AREAS, STATUSES, validateDemos, demoActions, labStats, countMatches, isSafeUrl, type Demo } from '../src/scripts/demos';

type Lang = 'es' | 'en';
const lab = { es: '/demos/', en: '/en/demos/' } as const;
const demos = [...(catalog.demos as Demo[])].sort((a, b) => a.order - b.order);
const statusText = {
  es: { disponible: 'Disponible', 'en-desarrollo': 'En desarrollo', proximamente: 'Próximamente' },
  en: { disponible: 'Available', 'en-desarrollo': 'In development', proximamente: 'Coming soon' },
} as Record<Lang, Record<string, string>>;
const areaText = {
  es: { 'desarrollo-web': 'Desarrollo web', 'bases-de-datos': 'Bases de datos', 'analisis-reporteria': 'Análisis y reportería', automatizacion: 'Automatización' },
  en: { 'desarrollo-web': 'Web development', 'bases-de-datos': 'Databases', 'analisis-reporteria': 'Analytics and reporting', automatizacion: 'Automation' },
} as Record<Lang, Record<string, string>>;

const visibleCards = (page: Page) => page.locator('[data-lab-grid] > li:not([hidden])');
const chip = (page: Page, filter: 'area' | 'estado', value: string) => page.locator(`.lab-chip[data-filter="${filter}"][data-value="${value}"]`);

/** Espía window.sa_event antes de cargar (el script real de analítica no se carga en las pruebas). */
async function spyAnalytics(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __events: unknown[]; sa_event: unknown };
    w.__events = [];
    w.sa_event = (name: string, meta: Record<string, unknown>) => w.__events.push({ name, meta });
  });
}
const events = (page: Page) => page.evaluate(() => (window as unknown as { __events: { name: string; meta: Record<string, unknown> }[] }).__events);

// ---------------------------------------------------------------------------
// Datos (sin navegador; una sola vez, en el proyecto de escritorio)
// ---------------------------------------------------------------------------
test.describe('datos de demos.json', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'escritorio', 'prueba de datos: una sola vez'));

  test('el catálogo es válido y coincide con el estado aprobado', () => {
    expect(validateDemos(catalog, projects.projects as any)).toEqual([]);
    expect(demos.map((d) => [d.id, d.status])).toEqual([
      ['bellas-boutique', 'en-desarrollo'],
      ['soporte-patitos', 'en-desarrollo'],
      ['aves-costa-rica', 'en-desarrollo'],
      ['bi-lab', 'proximamente'],
      ['dataflow-studio', 'proximamente'],
    ]);
    expect(demos.some((d) => d.id.includes('freelance'))).toBe(false);
    for (const d of demos) {
      expect(d.demoUrl, d.id).toBeNull();
      expect(d.healthUrl, d.id).toBeNull();
      expect(d.version, d.id).toBeNull();
    }
    // Los proyectos futuros no inventan repositorios ni casos.
    for (const id of ['bi-lab', 'dataflow-studio']) {
      const d = demos.find((x) => x.id === id)!;
      expect(d.repositoryUrl).toBeNull();
      expect(d.caseStudyUrl).toBeNull();
      expect(d.image).toBeNull();
      expect(d.features.every((f) => f.status === 'futura')).toBe(true);
    }
    // Soporte: grupal y no comercializable.
    const sop = demos.find((d) => d.id === 'soporte-patitos')!;
    expect(sop.group).toBe(true);
    expect(sop.commercialEligibility).toBe('not-eligible');
    // Cada área tiene al menos una aplicación, y hay aplicaciones en varias áreas.
    for (const a of AREAS) expect(countMatches(demos, a, 'todos'), a).toBeGreaterThan(0);
    expect(demos.filter((d) => d.areas.length > 1).length).toBeGreaterThanOrEqual(4);
  });

  test('el validador rechaza estados, áreas y URL inválidos', () => {
    const bad = (mutate: (d: any) => void) => {
      const d = structuredClone(catalog) as any;
      mutate(d);
      return validateDemos(d, projects.projects as any);
    };
    const first = (d: any) => d.demos[0];
    expect(bad((d) => { first(d).status = 'activa'; })).not.toEqual([]);
    expect(bad((d) => { first(d).status = 'comprobando'; })).not.toEqual([]); // solo de interfaz
    expect(bad((d) => { first(d).areas = ['marketing']; })).not.toEqual([]);
    expect(bad((d) => { first(d).areas = []; })).not.toEqual([]);
    expect(bad((d) => { first(d).demoUrl = 'https://demo.eduardoleon.dev/'; })).not.toEqual([]); // sin estado "disponible"
    expect(bad((d) => { first(d).status = 'disponible'; })).not.toEqual([]); // "disponible" sin demoUrl
    expect(bad((d) => { first(d).status = 'disponible'; first(d).demoUrl = 'http://demo.eduardoleon.dev/'; })).not.toEqual([]);
    expect(bad((d) => { first(d).status = 'disponible'; first(d).demoUrl = 'https://demo.example.com/'; })).not.toEqual([]);
    expect(bad((d) => { first(d).status = 'disponible'; first(d).demoUrl = 'https://localhost:3000/'; })).not.toEqual([]);
    expect(bad((d) => { first(d).healthUrl = 'https://demo.eduardoleon.dev/healthz'; })).not.toEqual([]); // health sin demo
    expect(bad((d) => { d.demos[3].repositoryUrl = 'https://github.com/Eduardoleo/bi-lab'; })).not.toEqual([]); // repo inventado
    expect(bad((d) => { first(d).image = 'boutique-captura.png'; first(d).imageAlt = { es: 'x', en: 'x' }; })).not.toEqual([]); // captura no real
    expect(bad((d) => { d.demos[1].image = 'soporte-01-login.png'; d.demos[1].imageAlt = null; })).not.toEqual([]); // sin alt
    expect(bad((d) => { d.demos[1].commercialEligibility = 'eligible'; })).not.toEqual([]); // grupal
    expect(bad((d) => { d.demos[1].id = d.demos[0].id; })).not.toEqual([]);
    expect(bad((d) => { first(d).projectSlug = 'no-existe'; })).not.toEqual([]);
    expect(bad((d) => { first(d).features[0].status = 'casi'; })).not.toEqual([]);
    // Un caso válido de demo disponible sí pasa (preparación para las fases 5–7).
    expect(bad((d) => {
      first(d).status = 'disponible';
      first(d).demoUrl = 'https://boutique.demo.eduardoleon.dev/';
      first(d).healthUrl = 'https://boutique.demo.eduardoleon.dev/healthz';
    })).toEqual([]);
    expect(STATUSES).toEqual(['disponible', 'en-desarrollo', 'proximamente', 'mantenimiento', 'no-disponible', 'desconocido']);
  });

  test('las acciones nunca enlazan a una demo inexistente', () => {
    for (const d of demos) {
      const a = demoActions(d);
      expect(a.tryDemo, d.id).toBe(false);
      expect(a.checkHealth, d.id).toBe(false);
      expect(a.requestSimilar, d.id).toBe(d.commercialEligibility === 'eligible');
    }
    const live = { status: 'disponible', demoUrl: 'https://a.demo.eduardoleon.dev/', healthUrl: 'https://a.demo.eduardoleon.dev/healthz', caseStudyUrl: null, repositoryUrl: null, commercialEligibility: 'eligible' } as const;
    expect(demoActions(live)).toMatchObject({ tryDemo: true, checkHealth: true });
    expect(demoActions({ ...live, status: 'mantenimiento' })).toMatchObject({ tryDemo: false, checkHealth: false });
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('https://user:pw@demo.eduardoleon.dev/')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Páginas
// ---------------------------------------------------------------------------
for (const lang of ['es', 'en'] as const) {
  test.describe(`laboratorio ${lang}`, () => {
    test('responde, muestra las 5 aplicaciones con su estado y los indicadores calculados', async ({ page }) => {
      const res = await page.goto(lab[lang]);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveText(lang === 'es' ? 'Laboratorio de soluciones' : 'Solutions Lab');
      await expect(page.locator('[data-lab-grid] > li')).toHaveCount(demos.length);
      await expect(visibleCards(page)).toHaveCount(5);
      for (const d of demos) {
        const card = page.locator(`#app-${d.slug}`);
        await expect(card.locator('h3')).toHaveText(d.name[lang]);
        await expect(card).toHaveAttribute('data-status', d.status);
        await expect(card.locator('.lab-status')).toHaveText(statusText[lang][d.status]);
        for (const a of d.areas) await expect(card.locator('.lab-area-tags')).toContainText(areaText[lang][a]);
      }
      const s = labStats(demos);
      const stat = (i: number) => page.locator('.lab-stat dd').nth(i);
      await expect(stat(0)).toHaveText(String(s.total));
      await expect(stat(1)).toHaveText(String(s.inDevelopment));
      await expect(stat(2)).toHaveText(String(s.comingSoon));
      await expect(stat(3)).toHaveText(String(s.areas));
      await expect(stat(4)).toHaveText(String(s.technologies));
    });

    test('sin demoUrl no hay enlaces ni botones de demo, y los enlaces existentes son correctos', async ({ page }) => {
      await page.goto(lab[lang]);
      await expect(page.locator('[data-track-demo]')).toHaveCount(0);
      await expect(page.locator('[data-health-url]')).toHaveCount(0);
      await expect(page.locator('[data-demo-off]')).toHaveCount(demos.length);
      for (const d of demos) {
        const card = page.locator(`#app-${d.slug}`);
        const hrefs = await card.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        const allowed = [d.caseStudyUrl?.[lang], d.repositoryUrl, lang === 'es' ? '/cotizar/' : '/en/quote/'].filter(Boolean);
        for (const h of hrefs) expect(allowed, `${d.id}: ${h}`).toContain(h);
        await expect(card.locator('[data-track-case]')).toHaveCount(d.caseStudyUrl ? 1 : 0);
        await expect(card.locator('[data-track-repo]')).toHaveCount(d.repositoryUrl ? 1 : 0);
        await expect(card.locator(`a[href="${lang === 'es' ? '/cotizar/' : '/en/quote/'}"]`)).toHaveCount(d.commercialEligibility === 'eligible' ? 1 : 0);
      }
      // Imágenes: solo capturas reales y con texto alternativo.
      const imgs = page.locator('.lab-visual img');
      await expect(imgs).toHaveCount(demos.filter((d) => d.image).length);
      for (const alt of await imgs.evaluateAll((els) => els.map((e) => e.getAttribute('alt') ?? ''))) expect(alt.length).toBeGreaterThan(20);
    });

    test('el cambio de idioma conserva la sección', async ({ page }) => {
      await page.goto(lab[lang]);
      const other = lang === 'es' ? 'en' : 'es';
      await expect(page.locator('a.lang-switch')).toHaveAttribute('href', lab[other]);
      await expect(page.locator(`link[rel="alternate"][hreflang="${other === 'es' ? 'es-CR' : 'en'}"]`)).toHaveAttribute('href', `${SITE_URL}${lab[other]}`);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE_URL}${lab[lang]}`);
    });
  });
}

test.describe('filtros del laboratorio', () => {
  test('cada área filtra con el contador exacto, sin recargar, y una app puede estar en varias áreas', async ({ page }) => {
    await page.goto(lab.es);
    await page.evaluate(() => ((window as unknown as { __marker: boolean }).__marker = true));
    for (const a of AREAS) {
      await chip(page, 'area', a).click();
      const n = countMatches(demos, a, 'todos');
      await expect(visibleCards(page)).toHaveCount(n);
      await expect(page.locator('[data-lab-count]')).toContainText(`${n} aplicaci`);
      await expect(page.locator('[data-lab-count]')).toContainText(`de ${demos.length}`);
      await expect(chip(page, 'area', a)).toHaveAttribute('aria-pressed', 'true');
      await expect(page).toHaveURL(new RegExp(`\\?area=${a}$`));
      const ids = await visibleCards(page).evaluateAll((els) => els.map((e) => e.id.replace('app-', '')));
      expect(ids).toEqual(demos.filter((d) => d.areas.includes(a)).map((d) => d.slug));
    }
    // Boutique aparece en desarrollo web, bases de datos y reportería.
    const boutique = demos.find((d) => d.id === 'bellas-boutique')!;
    expect(boutique.areas.length).toBe(3);
    expect(await page.evaluate(() => (window as unknown as { __marker?: boolean }).__marker)).toBe(true); // no hubo recarga
  });

  test('estado vacío, combinación de filtros y restablecer', async ({ page }) => {
    await page.goto(lab.es);
    await expect(page.locator('[data-lab-empty]')).toBeHidden();
    await chip(page, 'estado', 'disponible').click();
    await expect(visibleCards(page)).toHaveCount(0);
    await expect(page.locator('[data-lab-empty]')).toBeVisible();
    await expect(page.locator('[data-lab-empty]')).toContainText('Todavía no hay demostraciones públicas activas');
    await expect(page.locator('[data-lab-count]')).toContainText('0 aplicaciones');
    // Combinación área + estado.
    await chip(page, 'estado', 'proximamente').click();
    await chip(page, 'area', 'bases-de-datos').click();
    await expect(visibleCards(page)).toHaveCount(countMatches(demos, 'bases-de-datos', 'proximamente'));
    await expect(page).toHaveURL(/area=bases-de-datos/);
    await expect(page).toHaveURL(/estado=proximamente/);
    // Restablecer.
    const reset = page.locator('.lab-resultbar [data-lab-reset]');
    await expect(reset).toBeVisible();
    await reset.click();
    await expect(visibleCards(page)).toHaveCount(demos.length);
    await expect(reset).toBeHidden();
    await expect(chip(page, 'area', 'todas')).toBeFocused();
    await expect(page).toHaveURL(/\/demos\/$/);
  });

  test('el filtro de la URL se aplica al cargar y los valores inválidos se ignoran', async ({ page }) => {
    await page.goto(`${lab.en}?area=automatizacion`);
    await expect(visibleCards(page)).toHaveCount(countMatches(demos, 'automatizacion', 'todos'));
    await expect(chip(page, 'area', 'automatizacion')).toHaveAttribute('aria-pressed', 'true');
    await page.goto(`${lab.en}?area=<script>&estado=x`);
    await expect(visibleCards(page)).toHaveCount(demos.length);
  });

  test('funciona solo con teclado (Tab, Enter y Espacio)', async ({ page }) => {
    await page.goto(lab.es);
    await chip(page, 'area', 'todas').focus();
    await page.keyboard.press('Tab');
    await expect(chip(page, 'area', 'desarrollo-web')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(visibleCards(page)).toHaveCount(countMatches(demos, 'desarrollo-web', 'todos'));
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(chip(page, 'area', 'automatizacion')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(visibleCards(page)).toHaveCount(countMatches(demos, 'automatizacion', 'todos'));
    // Los enlaces de las tarjetas visibles son alcanzables con Tab.
    const firstCase = visibleCards(page).first().locator('a').first();
    await firstCase.focus();
    await expect(firstCase).toBeFocused();
  });

  test('axe sin hallazgos con filtros aplicados y estado vacío (claro y oscuro)', async ({ page }) => {
    for (const theme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.goto(`${lab.es}?estado=disponible`);
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
      await expect(page.locator('[data-lab-empty]')).toBeVisible();
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(r.violations.map((v) => `${v.id} (${v.impact})`), theme).toEqual([]);
    }
  });
});

test.describe('analítica del laboratorio', () => {
  test('registra visita, filtro, caso y repositorio, sin datos personales ni eventos de demo', async ({ page }) => {
    await spyAnalytics(page);
    await page.goto(lab.es);
    await chip(page, 'area', 'automatizacion').click();
    await chip(page, 'area', 'todas').click();
    const repo = page.locator('#app-bellas-boutique [data-track-repo]');
    await repo.evaluate((a) => a.addEventListener('click', (e) => e.preventDefault()));
    await repo.click();
    const caseLink = page.locator('#app-aves-costa-rica [data-track-case]');
    await caseLink.evaluate((a) => a.addEventListener('click', (e) => e.preventDefault()));
    await caseLink.click();
    const ev = await events(page);
    expect(ev).toEqual([
      { name: 'lab_visita', meta: { idioma: 'es' } },
      { name: 'lab_filtro', meta: { idioma: 'es', tipo: 'area', valor: 'automatizacion' } },
      { name: 'lab_filtro', meta: { idioma: 'es', tipo: 'area', valor: 'todas' } },
      { name: 'lab_repo', meta: { idioma: 'es', proyecto: 'bellas-boutique' } },
      { name: 'lab_caso', meta: { idioma: 'es', proyecto: 'aves-costa-rica' } },
    ]);
    expect(ev.some((e) => e.name === 'demo_click')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Integración con el resto del sitio
// ---------------------------------------------------------------------------
test('el menú, la portada y los casos enlazan al laboratorio', async ({ page, isMobile }) => {
  for (const lang of ['es', 'en'] as const) {
    await page.goto(lang === 'es' ? '/' : '/en/');
    if (isMobile) await page.locator('.menu-toggle').click();
    const nav = page.locator('#menu nav a', { hasText: lang === 'es' ? 'Laboratorio' : 'Lab' });
    await expect(nav).toBeVisible();
    await expect(nav).toHaveAttribute('href', lab[lang]);
    await expect(page.locator(`#proyectos .lab-teaser a[href="${lab[lang]}"]`)).toBeVisible();
    await nav.click();
    await expect(page).toHaveURL(new RegExp(`${lab[lang]}$`));
    await expect(page.locator(`#menu nav a[href="${lab[lang]}"]`)).toHaveAttribute('aria-current', 'page');
  }
  for (const d of demos.filter((x) => x.caseStudyUrl)) {
    await page.goto(d.caseStudyUrl!.es);
    await expect(page.locator(`.case-links a[href="/demos/#app-${d.slug}"]`)).toHaveCount(1);
  }
});

test('el sitemap contiene las rutas nuevas con su alternativa de idioma', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  expect(sitemap).toContain(`${SITE_URL}/demos/`);
  expect(sitemap).toContain(`${SITE_URL}/en/demos/`);
});

test('JSON-LD de la colección y título del laboratorio', async ({ page }) => {
  await page.goto(lab.en);
  await expect(page).toHaveTitle(/^Solutions Lab \| /);
  const ld = await page.locator('script[type="application/ld+json"]').evaluateAll((s) => s.map((x) => JSON.parse(x.textContent ?? '{}')));
  const col = ld.find((x) => x['@type'] === 'CollectionPage');
  expect(col.mainEntity.numberOfItems).toBe(demos.length);
  expect(col.mainEntity.itemListElement.map((i: { name: string }) => i.name)).toEqual(demos.map((d) => d.name.en));
});

test('sin desbordamiento horizontal en 360, 390, 768, 1024 y 1440 px', async ({ page }, info) => {
  test.skip(info.project.name !== 'escritorio', 'los anchos se fijan a mano: una sola vez');
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [lab.es, lab.en, '/']) {
      await page.goto(path);
      const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(sw, `${path} a ${width}px`).toBeLessThanOrEqual(iw);
    }
  }
});

test('la cabecera cabe en una línea con 7 enlaces entre 900 y 1440 px', async ({ page }, info) => {
  test.skip(info.project.name !== 'escritorio', 'los anchos se fijan a mano: una sola vez');
  for (const width of [900, 1024, 1200, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/', '/en/']) {
      await page.goto(path);
      const h = await page.locator('.site-header').evaluate((e) => e.getBoundingClientRect().height);
      expect(h, `${path} a ${width}px`).toBeLessThan(80);
    }
  }
});
