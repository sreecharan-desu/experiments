/*
 * In-browser demo backend for the static preview, so no requests go to the
 * :3001 / :3002 APIs (which do not exist on static hosting). It is switched on
 * only by the portal build, which flips STATIC_PREVIEW below; running the app
 * locally (npm start) always uses the real NestJS APIs. Add ?live to the URL to
 * bypass the demo even in the static preview.
 *
 * Everything lives in memory and resets on reload. Reads go through a tiny
 * simulated cache (first read "slow", repeats "fast"), and vendor writes
 * invalidate it. The timings are simulated, not measured.
 */
(() => {
  'use strict';

  const STATIC_PREVIEW = false;
  const enabled = STATIC_PREVIEW && !new URLSearchParams(location.search).has('live');
  if (!enabled) {
    window.DemoApi = { enabled: false };
    return;
  }

  const img = (name) => new URL(`images/${name}.svg`, document.baseURI).pathname;
  const now = () => new Date().toISOString();

  const categories = [
    'Writing', 'Desk', 'Paper', 'Lighting', 'Storage', 'Studio', 'Textiles', 'Tools',
  ].map((name, i) => ({
    id: i + 1, name, slug: name.toLowerCase(), createdAt: now(), updatedAt: now(),
  }));

  // [name, category id, price (INR), stock, image, description]
  const seed = [
    ['Walnut pen', 1, 1450, 40, 'walnut-pen', 'Turned walnut pen with a smooth gel refill.'],
    ['Ink bottle', 1, 650, 85, 'ink-bottle', 'Fountain pen ink in a weighted glass bottle.'],
    ['Tin pencil case', 1, 520, 60, 'tin-pencil-case', 'Slim tin case that fits twelve pencils.'],
    ['Brass sharpener', 1, 380, 120, 'brass-sharpener', 'Solid brass single-hole sharpener.'],
    ['Felt desk mat', 2, 1900, 25, 'felt-desk-mat', 'Wool felt mat sized for a keyboard and mouse.'],
    ['Oak monitor stand', 2, 3400, 12, 'oak-monitor-stand', 'Oak riser with a shelf for notebooks.'],
    ['Ash desk tray', 2, 1250, 33, 'ash-desk-tray', 'Shallow ash tray for small desk items.'],
    ['Linen notebook', 3, 480, 150, 'linen-notebook', 'A5 notebook, linen cover, 160 pages.'],
    ['Grid writing pad', 3, 290, 200, 'grid-writing-pad', 'Tear-off pad with a 5 mm grid.'],
    ['Index card set', 3, 220, 300, 'index-card-set', 'One hundred ruled index cards.'],
    ['Task lamp', 4, 4200, 9, 'task-lamp', 'Adjustable task lamp with a warm LED.'],
    ['Paper shade lamp', 4, 2750, 14, 'paper-shade-lamp', 'Table lamp with a folded paper shade.'],
    ['Pocket torch', 4, 890, 70, 'pocket-torch', 'Rechargeable aluminium pocket torch.'],
    ['Stacking box', 5, 760, 48, 'stacking-box', 'Stackable box for loose papers.'],
    ['Canvas tote', 5, 940, 36, 'canvas-tote', 'Heavy canvas tote with an inner pocket.'],
    ['Canvas tool roll', 5, 1380, 0, 'canvas-tool-roll', 'Roll-up canvas case for pens and brushes.'],
    ['Brush set', 6, 1120, 44, 'brush-set', 'Six brushes in assorted sizes.'],
    ['Folio print', 6, 1800, 18, 'folio-print', 'Archival folio print, unframed.'],
    ['Grid print', 6, 1500, 22, 'grid-print', 'Geometric grid print on cotton paper.'],
    ['Index print', 6, 1500, 5, 'index-print', 'Typographic index print on cotton paper.'],
    ['Linen cloth', 7, 420, 90, 'linen-cloth', 'Washed linen cloth for cleaning screens and lenses.'],
    ['Wool coaster set', 7, 650, 55, 'wool-coaster-set', 'Four felted wool coasters.'],
    ['Brass ruler', 8, 980, 31, 'brass-ruler', '30 cm brass ruler with etched marks.'],
    ['Steel scissors', 8, 770, 62, 'steel-scissors', 'Stainless steel paper scissors.'],
  ];

  let products = seed.map(([name, categoryId, price, stock, image, description], i) => ({
    id: i + 1, name, description, priceCents: price * 100, currency: 'INR', stock,
    imageUrl: img(image), categoryId, createdAt: now(), updatedAt: now(),
  }));
  let nextProductId = products.length + 1;
  let nextCategoryId = categories.length + 1;

  // simulated cache + counters
  const cache = new Set();
  const counters = { hits: 0, misses: 0, coalesced: 0, published: 0, dbQueries: 0 };
  let token = '';

  class DemoError extends Error {
    constructor(message, status) {
      super(message);
      this.status = status;
    }
  }

  const view = (p) => ({ ...p, category: categories.find((c) => c.id === p.categoryId) || null });

  function read(key, produce) {
    const hit = cache.has(key);
    if (hit) counters.hits++;
    else {
      counters.misses++;
      counters.dbQueries++;
      cache.add(key);
    }
    return { data: produce(), ms: hit ? 1 + Math.random() * 2 : 18 + Math.random() * 22 };
  }

  function requireAuth() {
    if (!token) throw new DemoError('Sign in again to update products.', 401);
  }

  function write() {
    cache.clear();
    counters.published++;
  }

  function validateProduct(body, partial) {
    const out = {};
    if (!partial || body.name !== undefined) {
      if (!String(body.name || '').trim()) throw new DemoError('name should not be empty', 400);
      out.name = String(body.name).trim().slice(0, 200);
    }
    if (body.description !== undefined) out.description = body.description || null;
    if (body.priceCents !== undefined) {
      if (!Number.isInteger(body.priceCents) || body.priceCents < 0) throw new DemoError('priceCents must be a non-negative integer', 400);
      out.priceCents = body.priceCents;
    }
    if (body.stock !== undefined) out.stock = Math.max(0, Math.trunc(Number(body.stock)) || 0);
    if (body.imageUrl !== undefined) out.imageUrl = body.imageUrl || null;
    if (body.currency !== undefined) out.currency = String(body.currency).toUpperCase().slice(0, 3);
    if (body.categoryId !== undefined) {
      if (!categories.some((c) => c.id === Number(body.categoryId))) throw new DemoError('categoryId does not exist', 400);
      out.categoryId = Number(body.categoryId);
    }
    return out;
  }

  function listProducts(params) {
    const page = Math.max(1, Number(params.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.get('limit')) || 12));
    const q = (params.get('q') || '').trim().toLowerCase();
    const categoryId = Number(params.get('categoryId')) || 0;
    const filtered = products.filter(
      (p) => (!categoryId || p.categoryId === categoryId)
        && (!q || `${p.name} ${p.description || ''}`.toLowerCase().includes(q)),
    );
    const items = filtered.slice((page - 1) * limit, page * limit).map(view);
    return { items, total: filtered.length, page, limit, pages: Math.ceil(filtered.length / limit) };
  }

  function route(path, options) {
    const method = (options.method || 'GET').toUpperCase();
    const url = new URL(path, 'http://demo.invalid');
    const body = options.body || {};
    const seg = url.pathname.replace(/^\/api\/v1\//, '').split('/');
    const id = Number(seg[1]);

    if (seg[0] === 'auth') {
      if (seg[1] === 'login') {
        if (body.username === 'vendor' && body.password === 'catalog-demo') {
          token = `demo-${Math.random().toString(36).slice(2)}`;
          return { data: { token, username: 'vendor' } };
        }
        throw new DemoError('Invalid credentials', 401);
      }
      if (seg[1] === 'me') { requireAuth(); return { data: { username: 'vendor' } }; }
      if (seg[1] === 'logout') { token = ''; return { data: null, status: 204 }; }
    }
    if (seg[0] === 'cache') {
      return { data: { enabled: false, simulated: true, localEntries: cache.size, singleFlight: true } };
    }
    if (seg[0] === 'categories') {
      if (method === 'GET') return { data: { items: categories } };
      requireAuth();
      if (method === 'POST' || method === 'PATCH') {
        const name = String(body.name || '').trim();
        if (!name) throw new DemoError('name should not be empty', 400);
        let cat = method === 'PATCH' ? categories.find((c) => c.id === id) : null;
        if (method === 'PATCH' && !cat) throw new DemoError('Category not found', 404);
        if (!cat) { cat = { id: nextCategoryId++, createdAt: now() }; categories.push(cat); }
        Object.assign(cat, { name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), updatedAt: now() });
        write();
        return { data: cat };
      }
      if (method === 'DELETE') {
        if (products.some((p) => p.categoryId === id)) throw new DemoError('Move or delete the products in this category first.', 409);
        const idx = categories.findIndex((c) => c.id === id);
        if (idx < 0) throw new DemoError('Category not found', 404);
        categories.splice(idx, 1);
        write();
        return { data: null, status: 204 };
      }
    }
    if (seg[0] === 'products') {
      if (method === 'GET' && !seg[1]) {
        const key = `list:${url.search}`;
        const r = read(key, () => listProducts(url.searchParams));
        return { data: r.data, ms: r.ms };
      }
      if (method === 'GET') {
        const r = read(`p:${id}`, () => {
          const p = products.find((x) => x.id === id);
          if (!p) throw new DemoError('Product not found', 404);
          return view(p);
        });
        return { data: r.data, ms: r.ms };
      }
      requireAuth();
      if (method === 'POST') {
        const p = { id: nextProductId++, description: null, currency: 'INR', stock: 0, imageUrl: null,
          ...validateProduct(body, false), createdAt: now(), updatedAt: now() };
        if (!p.categoryId) throw new DemoError('categoryId is required', 400);
        products.unshift(p);
        write();
        return { data: view(p), status: 201 };
      }
      const p = products.find((x) => x.id === id);
      if (!p) throw new DemoError('Product not found', 404);
      if (method === 'PATCH') {
        Object.assign(p, validateProduct(body, true), { updatedAt: now() });
        write();
        return { data: view(p) };
      }
      if (method === 'DELETE') {
        products = products.filter((x) => x.id !== id);
        write();
        return { data: null, status: 204 };
      }
    }
    throw new DemoError('Not found', 404);
  }

  window.DemoApi = {
    enabled: true,
    docsUrl: 'https://github.com/sreecharan-desu/experiments/tree/main/apps/redis-crud-cache-demo#readme',
    async request(path, options = {}) {
      await new Promise((r) => setTimeout(r, 25));
      const started = performance.now();
      const out = route(path, options);
      return {
        data: out.data,
        status: out.status || 200,
        durationMs: out.ms ?? performance.now() - started,
      };
    },
    metricsText() {
      return [
        `demo_cache_requests_total{result="hit"} ${counters.hits}`,
        `demo_cache_requests_total{result="miss"} ${counters.misses}`,
        `demo_cache_coalesced_total ${counters.coalesced}`,
        `demo_outbox_events_total{status="published"} ${counters.published}`,
        `demo_db_queries_total ${counters.dbQueries}`,
      ].join('\n');
    },
  };
})();
