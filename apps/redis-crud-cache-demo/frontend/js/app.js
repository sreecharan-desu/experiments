(() => {
  'use strict';

  const STORAGE_KEY = 'catalog.settings.v2';
  const STORE_LIMIT = 12;
  const ADMIN_LIMIT = 100;

  const defaultSettings = {
    vendorUrl: `http://${location.hostname || '127.0.0.1'}:3001`,
    customerUrl: `http://${location.hostname || '127.0.0.1'}:3002`,
    token: '',
    username: '',
  };

  const state = {
    settings: loadSettings(),
    view: 'store',
    authenticated: false,
    pendingView: 'admin',
    categories: [],
    storeProducts: [],
    storeTotal: 0,
    storePage: 1,
    storePages: 0,
    storeQuery: '',
    storeCategory: '',
    storeSeq: 0,
    storeLoading: false,
    storeLoaded: false,
    adminProducts: [],
    adminTotal: 0,
    lastWriteMs: null,
    cacheInfo: null,
    metrics: null,
    detailId: null,
    detailReads: [],
    statusTimer: null,
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const els = {
    authView: $('#authView'),
    appShell: $('#appShell'),
    loginForm: $('#loginForm'),
    loginUsername: $('#loginUsername'),
    loginPassword: $('#loginPassword'),
    loginError: $('#loginError'),
    loginSubmit: $('#loginSubmit'),
    browseStore: $('#browseStore'),
    authSettings: $('#authSettings'),
    useDemoAccount: $('#useDemoAccount'),
    authAction: $('#authAction'),
    apiStatus: $('#apiStatus'),
    customerDot: $('.status-dot[data-service="customer"]'),
    vendorDot: $('.status-dot[data-service="vendor"]'),
    docsLink: $('#docsLink'),
    settingsButton: $('#settingsButton'),
    storeView: $('#storeView'),
    adminView: $('#adminView'),
    storeSearch: $('#storeSearch'),
    storeCategory: $('#storeCategory'),
    storeMeta: $('#storeMeta'),
    productGrid: $('#productGrid'),
    pagination: $('#storePagination'),
    prevPage: $('#prevPage'),
    nextPage: $('#nextPage'),
    pageInfo: $('#pageInfo'),
    lastRead: $('#lastRead'),
    storeRefresh: $('#storeRefresh'),
    adminRefresh: $('#adminRefresh'),
    newProductButton: $('#newProductButton'),
    newCategoryButton: $('#newCategoryButton'),
    statProducts: $('#statProducts'),
    statProductsHint: $('#statProductsHint'),
    statCategories: $('#statCategories'),
    statLatency: $('#statLatency'),
    statCache: $('#statCache'),
    statCacheHint: $('#statCacheHint'),
    adminProductRows: $('#adminProductRows'),
    adminProductBadge: $('#adminProductBadge'),
    adminTableNote: $('#adminTableNote'),
    categoryList: $('#categoryList'),
    cacheHitRate: $('#cacheHitRate'),
    cacheHitBar: $('#cacheHitBar'),
    cacheMissBar: $('#cacheMissBar'),
    cacheHitsMisses: $('#cacheHitsMisses'),
    cacheCoalesced: $('#cacheCoalesced'),
    cacheLocalEntries: $('#cacheLocalEntries'),
    cacheOutbox: $('#cacheOutbox'),
    detailDialog: $('#detailDialog'),
    detailContent: $('#detailContent'),
    productDialog: $('#productDialog'),
    productForm: $('#productForm'),
    productFormTitle: $('#productFormTitle'),
    productFormEyebrow: $('#productFormEyebrow'),
    productSubmit: $('#productSubmit'),
    productCategory: $('#productCategory'),
    categoryDialog: $('#categoryDialog'),
    categoryForm: $('#categoryForm'),
    categoryFormTitle: $('#categoryFormTitle'),
    categorySubmit: $('#categorySubmit'),
    settingsDialog: $('#settingsDialog'),
    settingsForm: $('#settingsForm'),
    confirmDialog: $('#confirmDialog'),
    confirmTitle: $('#confirmTitle'),
    confirmMessage: $('#confirmMessage'),
    confirmAccept: $('#confirmAccept'),
    toastStack: $('#toastStack'),
  };

  // ---------------------------------------------------------------- helpers

  function loadSettings() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return { ...defaultSettings };
      return {
        vendorUrl: normalizeUrl(raw.vendorUrl) || defaultSettings.vendorUrl,
        customerUrl: normalizeUrl(raw.customerUrl) || defaultSettings.customerUrl,
        token: typeof raw.token === 'string' ? raw.token : '',
        username: typeof raw.username === 'string' ? raw.username : '',
      };
    } catch {
      return { ...defaultSettings };
    }
  }

  function normalizeUrl(value) {
    if (typeof value !== 'string') return '';
    return value.trim().replace(/\/+$/, '');
  }

  function saveSettings(next) {
    state.settings = next;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage can be unavailable in private or restricted modes */
    }
    applySettings();
  }

  function applySettings() {
    const vendorDocs = demo ? demo.docsUrl : `${state.settings.vendorUrl}/api/docs`;
    if (els.docsLink) els.docsLink.href = vendorDocs;
    $$('a[data-vendor-docs]').forEach((link) => {
      link.href = vendorDocs;
    });
    $$('a[data-customer-docs]').forEach((link) => {
      link.href = demo ? demo.docsUrl : `${state.settings.customerUrl}/api/docs`;
    });
  }

  // ------------------------------------------------------------------- auth

  function setLoginError(message) {
    els.loginError.textContent = message || '';
    els.loginError.hidden = !message;
  }

  function setLoginBusy(busy, label) {
    els.loginSubmit.disabled = busy;
    els.loginSubmit.textContent = label || (busy ? 'Checking…' : 'Sign in');
  }

  function openAuth(view = 'admin', message = '') {
    state.pendingView = view;
    state.authenticated = false;
    els.appShell.hidden = true;
    els.authView.hidden = false;
    if (!els.loginUsername.value) els.loginUsername.value = state.settings.username || '';
    els.loginPassword.value = '';
    setLoginBusy(false, 'Sign in');
    setLoginError(message);
    window.scrollTo(0, 0);
  }

  async function submitLogin(event) {
    event.preventDefault();
    const username = els.loginUsername.value.trim();
    const password = els.loginPassword.value;
    if (!username || !password) {
      setLoginError('Enter a username and password.');
      (username ? els.loginPassword : els.loginUsername).focus();
      return;
    }

    setLoginError('');
    setLoginBusy(true, 'Signing in…');
    try {
      const result = await request(state.settings.vendorUrl, '/api/v1/auth/login', {
        method: 'POST',
        body: { username, password },
      });
      state.authenticated = true;
      saveSettings({
        ...state.settings,
        token: result.data.token,
        username: result.data.username || username,
      });
      els.loginPassword.value = '';
      enterApp(state.pendingView || 'admin');
      toast(`Signed in as ${state.settings.username}`);
    } catch (error) {
      const rejected = error instanceof ApiError && error.status === 401;
      setLoginError(rejected ? 'That username or password is wrong.' : error.message);
      els.loginPassword.focus();
    } finally {
      setLoginBusy(false, 'Sign in');
    }
  }

  async function attemptSavedSession(target) {
    if (!state.settings.token) {
      if (target === 'store') enterApp('store');
      else openAuth('admin');
      return;
    }

    setLoginBusy(true, 'Checking session…');
    try {
      const result = await request(state.settings.vendorUrl, '/api/v1/auth/me', { auth: true });
      state.authenticated = true;
      if (result.data?.username) {
        saveSettings({ ...state.settings, username: result.data.username });
      }
      enterApp(target);
    } catch (error) {
      const rejected = error instanceof ApiError && error.status === 401;
      if (rejected) saveSettings({ ...state.settings, token: '', username: '' });
      openAuth(
        target === 'store' ? 'store' : 'admin',
        rejected ? 'Sign in again to update products.' : error.message,
      );
    } finally {
      setLoginBusy(false, 'Sign in');
    }
  }

  function enterApp(view) {
    els.authView.hidden = true;
    els.appShell.hidden = false;
    updateAuthAction();
    switchView(view === 'admin' ? 'admin' : 'store');
    window.scrollTo(0, 0);
  }

  async function signOut() {
    const token = state.settings.token;
    state.authenticated = false;
    saveSettings({ ...state.settings, token: '', username: '' });
    openAuth('admin');
    if (!token) return;
    try {
      await request(state.settings.vendorUrl, '/api/v1/auth/logout', {
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
      });
    } catch {
      /* the browser session is already cleared */
    }
  }

  function updateAuthAction() {
    els.authAction.textContent = state.authenticated ? 'Sign out' : 'Sign in';
    els.authAction.classList.toggle('button-ghost', state.authenticated);
    els.authAction.classList.toggle('button-primary', !state.authenticated);
  }

  function handleUnauthorized() {
    if (els.appShell.hidden) return;
    saveSettings({ ...state.settings, token: '', username: '' });
    state.authenticated = false;
    openAuth('admin', 'Sign in again to update products.');
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => {
      switch (char) {
        case '&': return '&amp;';
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '"': return '&quot;';
        default: return '&#39;';
      }
    });
  }

  function safeImage(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    const url = value.trim();
    if (/^https?:\/\//i.test(url) || /^data:image\//i.test(url) || url.startsWith('/')) {
      return escapeHtml(url);
    }
    return '';
  }

  function formatMoney(cents, currency = 'INR') {
    const amount = Number(cents) / 100;
    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: currency || 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currency || 'INR'} ${amount.toFixed(2)}`;
    }
  }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function timeAgo(value) {
    if (!value) return '—';
    const then = new Date(value).getTime();
    if (Number.isNaN(then)) return '—';
    const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
    if (seconds < 60) return 'just now';
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.round(hours / 24);
    if (days < 7) return `${days}d ago`;
    return formatDate(value);
  }

  function stockLabel(stock) {
    const value = Number(stock) || 0;
    if (value <= 0) return { className: 'is-out', text: 'Sold out' };
    if (value <= 5) return { className: 'is-low', text: `${value} left` };
    return { className: '', text: 'In stock' };
  }

  function slugify(value) {
    return String(value || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 140);
  }

  function debounce(fn, wait) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  }

  function encodeQuery(params) {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        search.set(key, String(value));
      }
    });
    const text = search.toString();
    return text ? `?${text}` : '';
  }

  function toast(message, type = 'success') {
    const node = document.createElement('div');
    node.className = `toast${type === 'error' ? ' is-error' : ''}`;
    node.textContent = message;
    node.addEventListener('click', () => dismissToast(node));
    els.toastStack.appendChild(node);
    setTimeout(() => dismissToast(node), type === 'error' ? 6500 : 4200);
  }

  function dismissToast(node) {
    if (!node.isConnected || node.classList.contains('is-leaving')) return;
    node.classList.add('is-leaving');
    setTimeout(() => node.remove(), 200);
  }

  // ------------------------------------------------------------------- api

  class ApiError extends Error {
    constructor(message, status, durationMs) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.durationMs = durationMs;
    }
  }

  const demo = window.DemoApi && window.DemoApi.enabled ? window.DemoApi : null;

  async function request(base, path, options = {}) {
    if (demo) {
      // Static preview: answer from the in-browser demo backend, no network.
      const started = performance.now();
      try {
        return await demo.request(path, options);
      } catch (error) {
        const durationMs = performance.now() - started;
        if (error.status === 401 && options.auth) handleUnauthorized();
        throw new ApiError(error.message, error.status || 0, durationMs);
      }
    }
    const url = `${base}${path}`;
    const headers = { accept: 'application/json', ...(options.headers || {}) };
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    if (options.auth && state.settings.token) {
      headers.authorization = `Bearer ${state.settings.token}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeout ?? 12000);
    const started = performance.now();

    try {
      const response = await fetch(url, {
        method: options.method || 'GET',
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: controller.signal,
      });
      const durationMs = performance.now() - started;
      if (!response.ok) {
        let message = `Request failed (${response.status})`;
        try {
          const body = await response.json();
          if (Array.isArray(body.message)) message = body.message.join(', ');
          else if (body.message) message = String(body.message);
        } catch {
          /* non-JSON error */
        }
        if (response.status === 401 && options.auth) {
          message = 'Sign in again to update products.';
          handleUnauthorized();
        }
        throw new ApiError(message, response.status, durationMs);
      }
      const data = response.status === 204 ? null : await response.json();
      return { data, durationMs, status: response.status };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      const durationMs = performance.now() - started;
      if (error.name === 'AbortError') {
        throw new ApiError('The API did not respond in time. Is it running?', 0, durationMs);
      }
      throw new ApiError(
        `Cannot reach ${base}. Start the APIs with "npm start".`,
        0,
        durationMs,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  const customerApi = (path, options) =>
    request(state.settings.customerUrl, path, options);
  const vendorApi = (path, options) =>
    request(state.settings.vendorUrl, path, { ...options, auth: true });

  // --------------------------------------------------------------- views

  function switchView(view) {
    if (view === 'admin' && !state.authenticated) {
      openAuth('admin');
      return;
    }

    state.view = view;
    $$('.view-tab').forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.view === view);
    });
    els.storeView.classList.toggle('is-active', view === 'store');
    els.adminView.classList.toggle('is-active', view === 'admin');
    if (view === 'admin') {
      loadAdmin();
    } else {
      loadStore({ skeleton: !state.storeLoaded });
    }
    history.replaceState(null, '', view === 'admin' ? '#vendor' : '#store');
  }

  // -------------------------------------------------------------- storefront

  async function loadCategories() {
    const { data } = await customerApi('/api/v1/categories');
    state.categories = Array.isArray(data?.items) ? data.items : [];
    renderCategoryOptions();
    renderCategoryList();
  }

  async function loadStore({ skeleton = true } = {}) {
    const seq = ++state.storeSeq;
    state.storeLoading = true;
    if (skeleton) renderSkeletons();

    const params = {
      page: state.storePage,
      limit: STORE_LIMIT,
      q: state.storeQuery,
      categoryId: state.storeCategory,
    };

    try {
      const [{ data, durationMs }, categoriesResult] = await Promise.all([
        customerApi(`/api/v1/products${encodeQuery(params)}`),
        state.categories.length
          ? Promise.resolve(null)
          : customerApi('/api/v1/categories').catch(() => null),
      ]);
      if (seq !== state.storeSeq) return;

      if (categoriesResult?.data) {
        state.categories = categoriesResult.data.items || [];
        renderCategoryOptions();
        renderCategoryList();
      }

      state.storeProducts = Array.isArray(data?.items) ? data.items : [];
      state.storeTotal = Number(data?.total) || 0;
      state.storePages = Number(data?.pages) || 0;
      if (state.storePages > 0 && state.storePage > state.storePages) {
        state.storePage = state.storePages;
        return loadStore({ skeleton: false });
      }

      renderStoreProducts();
      renderStoreMeta(data, durationMs);
      state.storeLoaded = true;
      els.lastRead.textContent = `${Math.round(durationMs)} ms`;
    } catch (error) {
      if (seq !== state.storeSeq) return;
      renderStoreError(error);
    } finally {
      if (seq === state.storeSeq) state.storeLoading = false;
    }
  }

  function renderSkeletons() {
    els.productGrid.innerHTML = Array.from({ length: 9 })
      .map(
        () => `
        <article class="product-card skeleton-card" aria-hidden="true">
          <div class="product-body">
            <div class="skeleton-line" style="width:34%"></div>
            <div class="skeleton-line is-title"></div>
            <div class="skeleton-line is-short"></div>
          </div>
        </article>`,
      )
      .join('');
    els.storeMeta.textContent = 'Loading…';
    els.pagination.hidden = true;
  }

  function renderStoreProducts() {
    if (!state.storeProducts.length) {
      els.productGrid.innerHTML = `
        <div class="empty-state">
          <h3>Nothing in this category</h3>
          <p>Try another search${state.storeCategory ? ' or category' : ''}, or add a product on the vendor desk.</p>
        </div>`;
      els.pagination.hidden = true;
      return;
    }

    els.productGrid.innerHTML = state.storeProducts
      .map((product) => {
        const image = safeImage(product.imageUrl);
        const stock = stockLabel(product.stock);
        const category = product.category?.name || 'Uncategorized';
        return `
          <article class="product-card" data-product-id="${Number(product.id)}" tabindex="0" role="button" aria-label="View ${escapeHtml(product.name)}">
            ${image ? `<div class="product-media"><img src="${image}" alt="${escapeHtml(product.name)}" loading="lazy" /></div>` : ''}
            <div class="product-body">
              <div class="product-meta">
                <span>${escapeHtml(category)}</span>
                <span class="stock-tag ${stock.className}">${escapeHtml(stock.text)}</span>
              </div>
              <h3>${escapeHtml(product.name)}</h3>
              <p>${escapeHtml(product.description || 'No description')}</p>
              <div class="product-footer">
                <span class="price">${escapeHtml(formatMoney(product.priceCents, product.currency))}</span>
              </div>
            </div>
          </article>`;
      })
      .join('');

    els.pagination.hidden = state.storePages <= 1;
    els.pageInfo.textContent = `Page ${state.storePage} of ${state.storePages}`;
    els.prevPage.disabled = state.storePage <= 1;
    els.nextPage.disabled = state.storePage >= state.storePages;
  }

  function renderStoreMeta(data, durationMs) {
    const shown = state.storeProducts.length;
    const total = Number(data?.total) || 0;
    els.storeMeta.textContent = total
      ? `${shown} of ${total.toLocaleString('en-IN')} product${total === 1 ? '' : 's'} · ${Math.round(durationMs)} ms`
      : '0 products';
  }

  function renderStoreError(error) {
    els.productGrid.innerHTML = `
      <div class="empty-state">
        <h3>Storefront is offline</h3>
        <p>${escapeHtml(error.message)}</p>
      </div>`;
    els.storeMeta.textContent = 'API offline';
    els.pagination.hidden = true;
  }

  async function openProduct(id) {
    state.detailId = id;
    state.detailReads = [];
    els.detailContent.innerHTML = `
      <div class="detail-layout">
        <div class="detail-body">
          <p class="meta">Customer read</p>
          <h2>Product ${Number(id)}</h2>
          <p class="detail-description">Fetching this product through the customer API.</p>
        </div>
      </div>`;
    showModal(els.detailDialog);
    await refreshProductDetail(id);
  }

  async function refreshProductDetail(id) {
    try {
      const { data, durationMs } = await customerApi(`/api/v1/products/${id}`);
      state.detailReads.push(Math.round(durationMs));
      renderProductDetail(data, durationMs);
    } catch (error) {
      els.detailContent.innerHTML = `
        <div class="detail-layout">
          <div class="detail-body">
            <p class="meta">Read failed</p>
            <h2>This product is missing</h2>
            <p class="detail-description">${escapeHtml(error.message)}</p>
            <button class="button button-ghost" type="button" data-close>Close</button>
          </div>
        </div>`;
    }
  }

  function renderProductDetail(product, durationMs) {
    const image = safeImage(product.imageUrl);
    const stock = stockLabel(product.stock);
    const category = product.category?.name || 'Uncategorized';
    const reads = state.detailReads
      .map(
        (ms, index) =>
          `<span class="read-chip${index === state.detailReads.length - 1 ? ' is-latest' : ''}">${ms} ms</span>`,
      )
      .join('');

    els.detailContent.innerHTML = `
      <div class="detail-layout${image ? ' has-media' : ''}">
        ${image ? `<div class="detail-media"><img src="${image}" alt="${escapeHtml(product.name)}" /></div>` : ''}
        <div class="detail-body">
          <p class="meta">${escapeHtml(category)}</p>
          <h2>${escapeHtml(product.name)}</h2>
          <p class="detail-description">${escapeHtml(product.description || 'No description')}</p>
          <div class="detail-price-row">
            <span class="detail-price">${escapeHtml(formatMoney(product.priceCents, product.currency))}</span>
            <span class="detail-stock ${stock.className}">${escapeHtml(stock.text)}</span>
          </div>
          <dl class="detail-meta">
            <div><dt>Product id</dt><dd>${Number(product.id)}</dd></div>
            <div><dt>Currency</dt><dd>${escapeHtml(product.currency || 'INR')}</dd></div>
            <div><dt>Stock</dt><dd>${Number(product.stock) || 0}</dd></div>
            <div><dt>Updated</dt><dd>${escapeHtml(formatDate(product.updatedAt))}</dd></div>
          </dl>
          <div class="read-probe">
            <div class="read-probe-head">
              <strong>Read record</strong>
              <button class="button button-small button-ghost" type="button" data-read-again="${Number(product.id)}">Read again</button>
            </div>
            <p>This read took <strong>${Math.round(durationMs)} ms</strong>. Read again to hit the cached path. A vendor write sends the next read back to Postgres.</p>
            <div class="read-history">${reads}</div>
          </div>
        </div>
      </div>`;
  }

  // ------------------------------------------------------------ admin panel

  async function loadAdmin() {
    els.adminProductRows.innerHTML = '<tr><td colspan="6" class="table-empty">Loading products…</td></tr>';
    try {
      const [productsResult, categoriesResult, cacheResult, metricsResult] =
        await Promise.allSettled([
          vendorApi(`/api/v1/products${encodeQuery({ page: 1, limit: ADMIN_LIMIT })}`),
          loadCategories(),
          customerApi('/api/v1/cache/info'),
          fetchMetrics(),
        ]);

      if (productsResult.status === 'fulfilled') {
        const data = productsResult.value.data;
        state.adminProducts = Array.isArray(data?.items) ? data.items : [];
        state.adminTotal = Number(data?.total) || state.adminProducts.length;
        renderAdminProducts();
        renderCategoryList();
        els.statProducts.textContent = state.adminTotal.toLocaleString('en-IN');
        els.statProductsHint.textContent = `${state.adminProducts.length} shown here`;
      } else {
        renderAdminError(productsResult.reason);
      }

      if (cacheResult.status === 'fulfilled') {
        state.cacheInfo = cacheResult.value.data;
        const info = state.cacheInfo;
        els.statCache.textContent = info?.enabled ? 'Redis on' : 'Redis off';
        els.statCacheHint.textContent = info
          ? `Local ${info.localEntries ?? 0} · single-flight ${info.singleFlight ? 'on' : 'off'}`
          : 'Cache info unavailable';
        els.cacheLocalEntries.textContent = String(info?.localEntries ?? '—');
      } else {
        els.statCache.textContent = 'Offline';
        els.statCacheHint.textContent = 'Cannot reach the customer API';
      }

      if (metricsResult.status === 'fulfilled') {
        state.metrics = metricsResult.value;
        renderMetrics();
      }

      els.statCategories.textContent = String(state.categories.length);
      if (categoriesResult.status === 'rejected') {
        els.categoryList.innerHTML = `<div class="category-empty">${escapeHtml(categoriesResult.reason.message)}</div>`;
      }
    } catch (error) {
      renderAdminError(error);
    }
  }

  function renderAdminProducts() {
    els.adminProductBadge.textContent = `${state.adminTotal.toLocaleString('en-IN')} product${state.adminTotal === 1 ? '' : 's'}`;
    els.adminTableNote.textContent = state.adminTotal > state.adminProducts.length
      ? `Showing ${state.adminProducts.length} of ${state.adminTotal.toLocaleString('en-IN')} products. Use the API for deeper pages.`
      : 'Every write clears the shared product cache.';

    if (!state.adminProducts.length) {
      els.adminProductRows.innerHTML = `
        <tr><td colspan="6" class="table-empty">
          No products yet. Add a category, then create the first product.
        </td></tr>`;
      return;
    }

    els.adminProductRows.innerHTML = state.adminProducts
      .map((product) => {
        const image = safeImage(product.imageUrl);
        const stock = Number(product.stock) || 0;
        const stockClass = stock <= 0 ? 'is-out' : stock <= 5 ? 'is-low' : '';
        return `
          <tr>
            <td>
              <div class="table-product">
                ${image ? `<span class="table-thumb"><img src="${image}" alt="" loading="lazy" /></span>` : ''}
                <span>
                  <strong>${escapeHtml(product.name)}</strong>
                  <small>Id ${Number(product.id)} · ${escapeHtml(product.currency || 'INR')}</small>
                </span>
              </div>
            </td>
            <td class="table-category">${escapeHtml(product.category?.name || '—')}</td>
            <td class="table-price">${escapeHtml(formatMoney(product.priceCents, product.currency))}</td>
            <td class="table-stock ${stockClass}">${stock}</td>
            <td class="table-date">${escapeHtml(timeAgo(product.updatedAt))}</td>
            <td>
              <div class="row-actions">
                <button class="icon-action" type="button" data-edit-product="${Number(product.id)}">Edit</button>
                <button class="icon-action is-danger" type="button" data-delete-product="${Number(product.id)}">Delete</button>
              </div>
            </td>
          </tr>`;
      })
      .join('');
  }

  function renderAdminError(error) {
    els.adminProductRows.innerHTML = `
      <tr><td colspan="6" class="table-empty">${escapeHtml(error.message)}</td></tr>`;
    els.adminProductBadge.textContent = 'Unavailable';
    els.adminTableNote.textContent = 'Check the API endpoint in Settings.';
    if (error.status !== 401) toast(error.message, 'error');
  }

  function renderCategoryOptions() {
    const options = state.categories
      .map(
        (category) =>
          `<option value="${Number(category.id)}">${escapeHtml(category.name)}</option>`,
      )
      .join('');

    // Category data can arrive while a product dialog is open. Preserve both
    // selections instead of letting the rebuild reset them to the first option.
    const currentFilter = els.storeCategory.value;
    const currentProductCategory = els.productCategory.value;
    els.storeCategory.innerHTML = `<option value="">All categories</option>${options}`;
    els.storeCategory.value = currentFilter;
    els.productCategory.innerHTML = `<option value="">Select a category</option>${options}`;
    els.productCategory.value = currentProductCategory;

    if (!state.categories.length) {
      els.productCategory.innerHTML = '<option value="">Create a category first</option>';
    }
  }

  function renderCategoryList() {
    if (!state.categories.length) {
      els.categoryList.innerHTML = '<div class="category-empty">No categories yet. Add one to start the catalog.</div>';
      return;
    }

    els.categoryList.innerHTML = state.categories
      .map(
        (category, index) => `
          <div class="category-item">
            <span class="category-index">${index + 1}</span>
            <span class="category-info">
              <strong>${escapeHtml(category.name)}</strong>
              <small>/${escapeHtml(category.slug)}</small>
            </span>
            <span class="category-actions">
              <button class="icon-action" type="button" data-edit-category="${Number(category.id)}" aria-label="Edit ${escapeHtml(category.name)}">Edit</button>
              <button class="icon-action is-danger" type="button" data-delete-category="${Number(category.id)}" aria-label="Delete ${escapeHtml(category.name)}">Delete</button>
            </span>
          </div>`,
      )
      .join('');
  }

  async function fetchMetrics() {
    if (demo) return parseMetrics(demo.metricsText());
    const response = await fetch(`${state.settings.customerUrl}/metrics`, {
      headers: { accept: 'text/plain' },
    });
    if (!response.ok) throw new Error(`metrics ${response.status}`);
    return parseMetrics(await response.text());
  }

  function parseMetrics(text) {
    return {
      hits: metricSum(text, 'demo_cache_requests_total', 'result="hit"'),
      misses: metricSum(text, 'demo_cache_requests_total', 'result="miss"'),
      coalesced: metricSum(text, 'demo_cache_coalesced_total'),
      published: metricSum(text, 'demo_outbox_events_total', 'status="published"'),
      dbQueries: metricSum(text, 'demo_db_queries_total'),
    };
  }

  function metricSum(text, name, labelFilter = '') {
    let total = 0;
    for (const line of text.split('\n')) {
      if (!line.startsWith(name) || line.startsWith('#')) continue;
      if (labelFilter && !line.includes(labelFilter)) continue;
      const value = Number(line.trim().split(/\s+/).pop());
      if (Number.isFinite(value)) total += value;
    }
    return total;
  }

  function renderMetrics() {
    const metrics = state.metrics;
    const lookups = metrics.hits + metrics.misses;
    const rate = lookups > 0 ? (metrics.hits / lookups) * 100 : 0;
    els.cacheHitRate.textContent = lookups ? `${rate.toFixed(1)}%` : '—';
    els.cacheHitsMisses.textContent = `${metrics.hits} / ${metrics.misses}`;
    els.cacheCoalesced.textContent = String(metrics.coalesced);
    els.cacheOutbox.textContent = String(metrics.published);

    if (els.cacheHitBar && els.cacheMissBar) {
      els.cacheHitBar.style.width = lookups ? `${rate.toFixed(1)}%` : '0%';
      els.cacheMissBar.style.width = lookups ? `${(100 - rate).toFixed(1)}%` : '0%';
    }
  }

  // ------------------------------------------------------------- forms

  function openProductDialog(product = null) {
    if (!state.categories.length) {
      toast('Create a category before adding products', 'error');
      openCategoryDialog();
      return;
    }

    els.productForm.reset();
    els.productForm.elements.id.value = product ? String(product.id) : '';
    els.productFormTitle.textContent = product ? 'Edit product' : 'New product';
    els.productFormEyebrow.textContent = product ? `Vendor write · product ${Number(product.id)}` : 'Vendor write';
    els.productSubmit.textContent = product ? 'Save changes' : 'Create product';
    updatePricePrefix();

    if (product) {
      els.productForm.elements.name.value = product.name || '';
      els.productForm.elements.description.value = product.description || '';
      els.productForm.elements.price.value = (Number(product.priceCents) / 100).toFixed(2);
      els.productForm.elements.stock.value = String(product.stock ?? 0);
      els.productForm.elements.currency.value = product.currency || 'INR';
      els.productForm.elements.imageUrl.value = product.imageUrl || '';
      els.productForm.elements.categoryId.value = String(product.categoryId || '');
      updatePricePrefix();
    } else {
      const firstCategory = state.categories[0];
      if (firstCategory) {
        els.productForm.elements.categoryId.value = String(firstCategory.id);
      }
    }
    updateImagePreview();
    showModal(els.productDialog);
    setTimeout(() => els.productForm.elements.name.focus(), 50);
  }

  function imageSrc(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    const url = value.trim();
    if (/^https?:\/\//i.test(url) || /^data:image\//i.test(url) || url.startsWith('/')) return url;
    return '';
  }

  function updateImagePreview() {
    const preview = $('#productImagePreview');
    const image = preview?.querySelector('img');
    if (!preview || !image) return;
    const src = imageSrc(els.productForm.elements.imageUrl.value);
    if (!src) {
      preview.hidden = true;
      image.removeAttribute('src');
      return;
    }
    preview.hidden = false;
    image.alt = els.productForm.elements.name.value.trim() || 'Product photo';
    image.src = src;
  }

  function updatePricePrefix() {
    const currency = els.productForm.elements.currency?.value || 'INR';
    const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '₹';
    const prefix = $('.input-prefix > span', els.productForm);
    if (prefix) prefix.textContent = symbol;
  }

  async function submitProduct(event) {
    event.preventDefault();
    const form = els.productForm;
    const id = form.elements.id.value;
    const payload = {
      name: form.elements.name.value.trim(),
      description: form.elements.description.value.trim() || null,
      priceCents: Math.round(Number(form.elements.price.value) * 100),
      stock: Math.round(Number(form.elements.stock.value)),
      currency: form.elements.currency.value,
      imageUrl: form.elements.imageUrl.value.trim() || null,
      categoryId: Number(form.elements.categoryId.value),
    };

    if (!payload.name || !Number.isFinite(payload.priceCents) || payload.priceCents < 0) {
      toast('Enter a name and a valid price', 'error');
      return;
    }
    if (!Number.isFinite(payload.stock) || payload.stock < 0) {
      toast('Stock must be zero or more', 'error');
      return;
    }

    els.productSubmit.disabled = true;
    const originalLabel = els.productSubmit.textContent;
    els.productSubmit.textContent = id ? 'Saving…' : 'Creating…';

    try {
      const result = id
        ? await vendorApi(`/api/v1/products/${id}`, { method: 'PATCH', body: payload })
        : await vendorApi('/api/v1/products', { method: 'POST', body: payload });
      state.lastWriteMs = result.durationMs;
      els.statLatency.textContent = `${Math.round(result.durationMs)} ms`;
      closeModal(els.productDialog);
      toast(id ? 'Product updated' : 'Product created');
      await Promise.all([loadAdmin(), loadStore({ skeleton: false })]);
    } catch (error) {
      if (error.status !== 401) toast(error.message, 'error');
    } finally {
      els.productSubmit.disabled = false;
      els.productSubmit.textContent = originalLabel;
    }
  }

  function openCategoryDialog(category = null) {
    els.categoryForm.reset();
    els.categoryForm.elements.id.value = category ? String(category.id) : '';
    els.categoryFormTitle.textContent = category ? 'Edit category' : 'New category';
    els.categorySubmit.textContent = category ? 'Save changes' : 'Create category';
    els.categoryForm.elements.slug.dataset.auto = category ? 'false' : 'true';

    if (category) {
      els.categoryForm.elements.name.value = category.name || '';
      els.categoryForm.elements.slug.value = category.slug || '';
    }
    showModal(els.categoryDialog);
    setTimeout(() => els.categoryForm.elements.name.focus(), 50);
  }

  async function submitCategory(event) {
    event.preventDefault();
    const form = els.categoryForm;
    const id = form.elements.id.value;
    const name = form.elements.name.value.trim();
    const slug = form.elements.slug.value.trim().toLowerCase();

    if (!name || !slug) {
      toast('Category name and slug are required', 'error');
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      toast('Slug must be lowercase words separated by hyphens', 'error');
      return;
    }

    els.categorySubmit.disabled = true;
    const originalLabel = els.categorySubmit.textContent;
    els.categorySubmit.textContent = id ? 'Saving…' : 'Creating…';

    try {
      const body = id ? { name, slug } : { name, slug };
      const result = id
        ? await vendorApi(`/api/v1/categories/${id}`, { method: 'PATCH', body })
        : await vendorApi('/api/v1/categories', { method: 'POST', body });
      state.lastWriteMs = result.durationMs;
      els.statLatency.textContent = `${Math.round(result.durationMs)} ms`;
      closeModal(els.categoryDialog);
      toast(id ? 'Category updated' : 'Category created');
      await Promise.all([loadAdmin(), loadStore({ skeleton: false })]);
    } catch (error) {
      if (error.status !== 401) toast(error.message, 'error');
    } finally {
      els.categorySubmit.disabled = false;
      els.categorySubmit.textContent = originalLabel;
    }
  }

  async function deleteProduct(id) {
    const product = state.adminProducts.find((item) => item.id === id);
    if (!product) return;
    const confirmed = await confirmAction({
      title: 'Delete product?',
      message: `"${product.name}" will be deleted. The shared cache will be cleared.`,
      confirmLabel: 'Delete product',
    });
    if (!confirmed) return;

    try {
      const result = await vendorApi(`/api/v1/products/${id}`, { method: 'DELETE' });
      state.lastWriteMs = result.durationMs;
      els.statLatency.textContent = `${Math.round(result.durationMs)} ms`;
      toast('Product deleted');
      await Promise.all([loadAdmin(), loadStore({ skeleton: false })]);
    } catch (error) {
      if (error.status !== 401) toast(error.message, 'error');
    }
  }

  async function deleteCategory(id) {
    const category = state.categories.find((item) => item.id === id);
    if (!category) return;
    const confirmed = await confirmAction({
      title: 'Delete category?',
      message: `"${category.name}" and every product in it will be deleted. The shared cache will be cleared.`,
      confirmLabel: 'Delete category',
    });
    if (!confirmed) return;

    try {
      const result = await vendorApi(`/api/v1/categories/${id}`, { method: 'DELETE' });
      state.lastWriteMs = result.durationMs;
      els.statLatency.textContent = `${Math.round(result.durationMs)} ms`;
      toast('Category deleted');
      await Promise.all([loadAdmin(), loadStore({ skeleton: false })]);
    } catch (error) {
      if (error.status !== 401) toast(error.message, 'error');
    }
  }

  // -------------------------------------------------------------- settings

  function openSettings() {
    els.settingsForm.elements.vendorUrl.value = state.settings.vendorUrl;
    els.settingsForm.elements.customerUrl.value = state.settings.customerUrl;
    showModal(els.settingsDialog);
  }

  function submitSettings(event) {
    event.preventDefault();
    const form = els.settingsForm;
    const vendorUrl = normalizeUrl(form.elements.vendorUrl.value);
    const customerUrl = normalizeUrl(form.elements.customerUrl.value);

    if (!/^https?:\/\//i.test(vendorUrl) || !/^https?:\/\//i.test(customerUrl)) {
      toast('URLs must start with http:// or https://', 'error');
      return;
    }

    saveSettings({ ...state.settings, vendorUrl, customerUrl });
    closeModal(els.settingsDialog);
    toast('Endpoints saved');
    checkStatus();
    if (!els.appShell.hidden) {
      if (state.view === 'admin') loadAdmin();
      else loadStore({ skeleton: false });
    }
  }

  // ---------------------------------------------------------------- status

  async function checkStatus() {
    const checks = [
      {
        dot: els.customerDot,
        run: () => customerApi('/api/v1/cache/info', { timeout: 4000 }),
      },
      {
        dot: els.vendorDot,
        run: async () => {
          if (demo) return demo.metricsText();
          const response = await fetch(`${state.settings.vendorUrl}/metrics`, {
            headers: { accept: 'text/plain' },
          });
          if (!response.ok) throw new Error(`vendor ${response.status}`);
          return response.text();
        },
      },
    ];

    await Promise.allSettled(
      checks.map(async ({ dot, run }) => {
        try {
          await run();
          dot.classList.add('is-ok');
          dot.classList.remove('is-down');
        } catch {
          dot.classList.add('is-down');
          dot.classList.remove('is-ok');
        }
      }),
    );
  }

  // --------------------------------------------------------------- modals

  function showModal(dialog) {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  function closeModal(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  let confirmResolve = null;

  function confirmAction({ title, message, confirmLabel = 'Delete' }) {
    if (confirmResolve) {
      const pending = confirmResolve;
      confirmResolve = null;
      closeModal(els.confirmDialog);
      pending(false);
    }

    els.confirmTitle.textContent = title;
    els.confirmMessage.textContent = message;
    els.confirmAccept.textContent = confirmLabel;

    return new Promise((resolve) => {
      confirmResolve = resolve;
      showModal(els.confirmDialog);
    });
  }

  // ---------------------------------------------------------------- events

  function bindEvents() {
    $$('.view-tab').forEach((tab) => {
      tab.addEventListener('click', () => switchView(tab.dataset.view));
    });
    $$('[data-view-link]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        switchView(link.dataset.viewLink);
      });
    });
    $$('[data-auth-link]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        enterApp(link.dataset.authLink || 'store');
      });
    });

    els.loginForm.addEventListener('submit', submitLogin);
    els.loginUsername.addEventListener('input', () => setLoginError(''));
    els.loginPassword.addEventListener('input', () => setLoginError(''));
    els.browseStore.addEventListener('click', () => enterApp('store'));
    els.authSettings.addEventListener('click', openSettings);
    els.useDemoAccount.addEventListener('click', () => {
      els.loginUsername.value = els.useDemoAccount.dataset.demoUsername || 'vendor';
      els.loginPassword.value = els.useDemoAccount.dataset.demoPassword || '';
      setLoginError('');
      els.loginPassword.focus();
    });
    els.authAction.addEventListener('click', () => {
      if (state.authenticated) signOut();
      else openAuth('admin');
    });

    els.settingsButton.addEventListener('click', openSettings);
    els.adminRefresh.addEventListener('click', loadAdmin);
    els.storeRefresh.addEventListener('click', () => loadStore());
    els.newProductButton.addEventListener('click', () => openProductDialog());
    els.newCategoryButton.addEventListener('click', () => openCategoryDialog());

    const onSearch = debounce(() => {
      state.storeQuery = els.storeSearch.value.trim();
      state.storePage = 1;
      loadStore();
    }, 350);
    els.storeSearch.addEventListener('input', onSearch);
    els.storeCategory.addEventListener('change', () => {
      state.storeCategory = els.storeCategory.value;
      state.storePage = 1;
      loadStore();
    });

    els.prevPage.addEventListener('click', () => {
      if (state.storePage <= 1) return;
      state.storePage -= 1;
      loadStore();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    els.nextPage.addEventListener('click', () => {
      if (state.storePage >= state.storePages) return;
      state.storePage += 1;
      loadStore();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    els.productGrid.addEventListener('click', (event) => {
      const card = event.target.closest('[data-product-id]');
      if (card) openProduct(Number(card.dataset.productId));
    });
    els.productGrid.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const card = event.target.closest('[data-product-id]');
      if (!card) return;
      event.preventDefault();
      openProduct(Number(card.dataset.productId));
    });

    els.adminProductRows.addEventListener('click', (event) => {
      const edit = event.target.closest('[data-edit-product]');
      if (edit) {
        const product = state.adminProducts.find(
          (item) => item.id === Number(edit.dataset.editProduct),
        );
        if (product) openProductDialog(product);
        return;
      }
      const remove = event.target.closest('[data-delete-product]');
      if (remove) deleteProduct(Number(remove.dataset.deleteProduct));
    });

    els.categoryList.addEventListener('click', (event) => {
      const edit = event.target.closest('[data-edit-category]');
      if (edit) {
        const category = state.categories.find(
          (item) => item.id === Number(edit.dataset.editCategory),
        );
        if (category) openCategoryDialog(category);
        return;
      }
      const remove = event.target.closest('[data-delete-category]');
      if (remove) deleteCategory(Number(remove.dataset.deleteCategory));
    });

    els.detailContent.addEventListener('click', (event) => {
      const again = event.target.closest('[data-read-again]');
      if (again) refreshProductDetail(Number(again.dataset.readAgain));
    });

    els.productForm.addEventListener('submit', submitProduct);
    els.productForm.elements.imageUrl.addEventListener('input', updateImagePreview);
    els.productForm.elements.name.addEventListener('input', updateImagePreview);
    els.categoryForm.addEventListener('submit', submitCategory);
    els.settingsForm.addEventListener('submit', submitSettings);

    els.confirmAccept.addEventListener('click', () => {
      const resolve = confirmResolve;
      confirmResolve = null;
      closeModal(els.confirmDialog);
      resolve?.(true);
    });
    els.confirmDialog.addEventListener('close', () => {
      if (els.confirmDialog.open) return;
      const resolve = confirmResolve;
      confirmResolve = null;
      resolve?.(false);
    });

    els.productForm.elements.currency.addEventListener('change', updatePricePrefix);
    els.categoryForm.elements.name.addEventListener('input', () => {
      const slugInput = els.categoryForm.elements.slug;
      if (slugInput.dataset.auto === 'true') slugInput.value = slugify(els.categoryForm.elements.name.value);
    });
    els.categoryForm.elements.slug.addEventListener('input', () => {
      if (els.categoryForm.elements.slug.value.trim()) {
        els.categoryForm.elements.slug.dataset.auto = 'false';
      }
    });

    // Close buttons and backdrop clicks for every dialog.
    $$('dialog').forEach((dialog) => {
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) closeModal(dialog);
        if (event.target.closest('[data-close]')) closeModal(dialog);
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        $$('dialog[open]').forEach((dialog) => closeModal(dialog));
      }
      if (event.key === '/' && !isTyping(event.target) && !els.appShell.hidden) {
        event.preventDefault();
        if (state.view !== 'store') switchView('store');
        els.storeSearch.focus();
      }
    });

    window.addEventListener('hashchange', () => {
      if (els.appShell.hidden) return;
      if (location.hash === '#vendor' && state.view !== 'admin') switchView('admin');
      if (location.hash !== '#vendor' && state.view !== 'store') switchView('store');
    });

    document.addEventListener(
      'error',
      (event) => {
        const image = event.target;
        if (!(image instanceof HTMLImageElement) || image.dataset.fallbackApplied) return;
        image.dataset.fallbackApplied = 'true';
        const preview = image.closest('.image-preview');
        if (preview) {
          preview.hidden = true;
          image.removeAttribute('src');
          return;
        }
        const media = image.closest('.product-media, .detail-media, .table-thumb');
        image.remove();
        if (!media) return;
        if (media.classList.contains('detail-media')) {
          media.closest('.detail-layout')?.classList.remove('has-media');
        }
        media.remove();
      },
      true,
    );
  }

  function isTyping(element) {
    if (!element) return false;
    const tag = element.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element.isContentEditable;
  }

  // ------------------------------------------------------------------ init

  function showDemoNotice() {
    const note = document.createElement('div');
    note.setAttribute('role', 'note');
    note.style.cssText =
      'position:sticky;top:0;z-index:50;padding:8px 16px;font:13px/1.4 system-ui,sans-serif;text-align:center;background:#fff7e6;color:#5c3d00;border-bottom:1px solid #f0d9a8';
    note.textContent =
      'Static demo: this runs on in-browser sample data (resets on reload), and cache timings are simulated. The real NestJS + Postgres + Redis APIs run locally with "npm start" (see the README).';
    document.body.prepend(note);
  }

  function init() {
    if (demo) showDemoNotice();
    applySettings();
    bindEvents();
    checkStatus();
    state.statusTimer = setInterval(checkStatus, 15000);

    const target = location.hash === '#store' ? 'store' : 'admin';
    if (state.settings.token) {
      attemptSavedSession(target);
    } else if (target === 'store') {
      enterApp('store');
    } else {
      openAuth('admin');
    }
  }

  init();
})();
