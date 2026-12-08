// Flujo de suscripción ISO 9001: catálogo → login Logto → empresa → Stripe.
// Config inyectada por el servidor en <script id="sub-config">.
import LogtoClient from 'https://esm.sh/@logto/browser@3.1.2';

const SELECTED_KEY = 'orcalabs_selected_tools'; // selección en curso
const PENDING_KEY = 'orcalabs_checkout_pending'; // '1' mientras el usuario está en Logto
const PURCHASED_KEY = 'orcalabs_checkout_tools'; // lo enviado a Stripe (para /suscripcion-exitosa)
const LANDING_PATH = '/integracion-iso';
const CALLBACK_PATH = '/integracion-iso/callback';

const cfg = JSON.parse(document.getElementById('sub-config').textContent);
const validKeys = new Set(cfg.tools.map((t) => t.key));

const $ = (id) => document.getElementById(id);
const modal = $('sub-modal');
// .page-wrapper crea su propio stacking context; el modal debe colgar de <body>
// para quedar por encima del nav fijo.
document.body.appendChild(modal);
const checks = Array.from(modal.querySelectorAll('.sub-tool-check'));
const steps = {
  catalog: $('sub-step-catalog'),
  loading: $('sub-step-loading'),
  org: $('sub-step-org')
};
const bar = $('sub-bar');
const errorEl = $('sub-error');

let logto = null;
if (cfg.logtoEndpoint && cfg.logtoAppId) {
  logto = new LogtoClient({
    endpoint: cfg.logtoEndpoint,
    appId: cfg.logtoAppId,
    // openid, profile y offline_access los agrega el SDK por defecto.
    scopes: ['email', 'urn:logto:scope:organizations'],
    resources: cfg.apiResource ? [cfg.apiResource] : []
  });
}

// ── Selección (persistida en localStorage) ─────────────────────────
function loadSelection () {
  try {
    const arr = JSON.parse(localStorage.getItem(SELECTED_KEY) || '[]');
    return Array.isArray(arr) ? arr.filter((k) => validKeys.has(k)) : [];
  } catch { return []; }
}
function saveSelection () {
  localStorage.setItem(SELECTED_KEY, JSON.stringify(currentSelection()));
}
function currentSelection () {
  return checks.filter((c) => c.checked).map((c) => c.value);
}
function syncChecks (keys) {
  const set = new Set(keys);
  checks.forEach((c) => { c.checked = set.has(c.value); });
  updateBar();
}
function updateBar () {
  const n = currentSelection().length;
  $('sub-count').textContent = String(n);
  $('sub-continue').disabled = n === 0;
}

// ── Modal / pasos ──────────────────────────────────────────────────
let lastFocus = null;
function openModal (step) {
  lastFocus = document.activeElement;
  modal.hidden = false;
  document.body.classList.add('sub-modal-open');
  showStep(step || 'catalog');
}
function closeModal () {
  modal.hidden = true;
  document.body.classList.remove('sub-modal-open');
  if (lastFocus) lastFocus.focus();
}
function showStep (name, loadingText) {
  Object.entries(steps).forEach(([k, el]) => { el.hidden = k !== name; });
  bar.hidden = name !== 'catalog';
  $('sub-modal-title').textContent = name === 'org' ? 'Datos de tu empresa' : 'Elige tus herramientas';
  if (loadingText) $('sub-loading-text').textContent = loadingText;
  setError('');
}
function setError (msg) {
  errorEl.textContent = msg;
  errorEl.hidden = !msg;
}

// ── Paso 2: login ──────────────────────────────────────────────────
async function continueToCheckout () {
  const tools = currentSelection();
  if (!tools.length) return;
  saveSelection();

  if (!logto) {
    showStep('org');
    $('sub-org-new').hidden = true;
    $('sub-org-existing').hidden = true;
    $('sub-pay').disabled = true;
    setError('El inicio de sesión no está configurado (LOGTO_ENDPOINT / LOGTO_APP_ID).');
    return;
  }

  showStep('loading', 'Verificando tu sesión…');
  if (await logto.isAuthenticated()) {
    await showOrgStep();
    return;
  }
  localStorage.setItem(PENDING_KEY, '1');
  showStep('loading', 'Redirigiendo a inicio de sesión…');
  await logto.signIn(window.location.origin + CALLBACK_PATH);
}

// ── Paso 3: empresa ────────────────────────────────────────────────
let orgMode = 'new'; // 'new' | 'existing'

async function showOrgStep () {
  showStep('loading', 'Cargando tus organizaciones…');
  let info;
  try {
    info = await logto.fetchUserInfo();
  } catch (err) {
    console.error('[subscription] fetchUserInfo', err);
    info = await logto.getIdTokenClaims().catch(() => ({}));
  }

  // organization_data trae nombres (userinfo); si no viene, usamos los IDs del token.
  const orgs = Array.isArray(info.organization_data) && info.organization_data.length
    ? info.organization_data.map((o) => ({ id: o.id, name: o.name || o.id }))
    : (info.organizations || []).map((id) => ({ id, name: id }));

  const who = info.name || info.username || info.email || '';
  $('sub-org-greeting').textContent = who ? `Hola, ${who}.` : 'Sesión iniciada.';

  const list = $('sub-org-list');
  list.replaceChildren();
  $('sub-pay').disabled = false;

  if (orgs.length === 0) {
    orgMode = 'new';
    $('sub-org-new').hidden = false;
    $('sub-org-existing').hidden = true;
  } else {
    orgMode = 'existing';
    $('sub-org-new').hidden = true;
    $('sub-org-existing').hidden = false;
    orgs.forEach((o, i) => {
      const label = document.createElement('label');
      label.className = 'sub-org-option';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'organization_id';
      input.value = o.id;
      input.checked = i === 0;
      const span = document.createElement('span');
      span.textContent = o.name;
      label.append(input, span);
      list.append(label);
    });
  }

  renderSummary();
  showStep('org');
  if (orgMode === 'new') $('sub-org-name').focus();
}

function renderSummary () {
  const sel = new Set(loadSelection());
  const names = cfg.tools.filter((t) => sel.has(t.key)).map((t) => t.title);
  const box = $('sub-summary');
  box.replaceChildren();
  const h = document.createElement('strong');
  h.textContent = `${names.length} herramienta${names.length === 1 ? '' : 's'} seleccionada${names.length === 1 ? '' : 's'}:`;
  const ul = document.createElement('ul');
  names.forEach((n) => { const li = document.createElement('li'); li.textContent = n; ul.append(li); });
  box.append(h, ul);
}

// ── Paso 4: API Central → Stripe ───────────────────────────────────
async function goToPayment (ev) {
  ev.preventDefault();
  setError('');
  const tools = loadSelection();
  if (!tools.length) { showStep('catalog'); return; }

  let organizationId = null;
  let organizationName = null;
  if (orgMode === 'new') {
    organizationName = $('sub-org-name').value.trim();
    if (!organizationName) { setError('Escribe el nombre de tu empresa.'); $('sub-org-name').focus(); return; }
  } else {
    const picked = modal.querySelector('input[name="organization_id"]:checked');
    if (!picked) { setError('Selecciona una empresa.'); return; }
    organizationId = picked.value;
  }

  const payBtn = $('sub-pay');
  payBtn.disabled = true;
  payBtn.textContent = 'Conectando con el pago…';
  try {
    const token = await logto.getAccessToken(cfg.apiResource || undefined);
    const res = await fetch(cfg.checkoutUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ tools, organization_id: organizationId, organization_name: organizationName })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || data.message || `Error ${res.status} al crear el pago.`);
    if (typeof data.url !== 'string' || !/^https:\/\//i.test(data.url)) throw new Error('La respuesta del servidor no incluye una URL de pago válida.');

    localStorage.setItem(PURCHASED_KEY, JSON.stringify(tools));
    window.location.assign(data.url);
  } catch (err) {
    console.error('[subscription] checkout', err);
    setError(err.message || 'No se pudo iniciar el pago. Intenta de nuevo.');
    payBtn.disabled = false;
    payBtn.textContent = 'Ir a pagar';
  }
}

// ── Eventos ────────────────────────────────────────────────────────
$('btn-iso9001').addEventListener('click', () => { syncChecks(loadSelection()); openModal('catalog'); });
modal.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', closeModal));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
checks.forEach((c) => c.addEventListener('change', () => { updateBar(); saveSelection(); }));
$('sub-select-all').addEventListener('click', () => { syncChecks([...validKeys]); saveSelection(); });
$('sub-clear').addEventListener('click', () => { syncChecks([]); saveSelection(); });
$('sub-continue').addEventListener('click', () => {
  continueToCheckout().catch((err) => {
    console.error('[subscription] continue', err);
    showStep('catalog');
    setError('');
    alert('No se pudo iniciar sesión. Intenta de nuevo.');
  });
});
$('sub-back').addEventListener('click', () => { syncChecks(loadSelection()); showStep('catalog'); });
$('sub-org-form').addEventListener('submit', goToPayment);
$('sub-org-name').addEventListener('input', () => setError(''));

// ── Regreso desde Logto ────────────────────────────────────────────
(async function resumeAfterLogin () {
  syncChecks(loadSelection());
  const isCallback = window.location.pathname.replace(/\/$/, '') === CALLBACK_PATH;
  if (!isCallback || !logto) return;

  openModal('loading');
  showStep('loading', 'Completando inicio de sesión…');
  try {
    if (await logto.isSignInRedirected(window.location.href)) {
      await logto.handleSignInCallback(window.location.href);
    }
  } catch (err) {
    console.error('[subscription] callback', err);
  } finally {
    window.history.replaceState({}, '', LANDING_PATH);
  }

  const pending = localStorage.getItem(PENDING_KEY) === '1';
  localStorage.removeItem(PENDING_KEY);
  if (pending && loadSelection().length && await logto.isAuthenticated()) {
    await showOrgStep();
  } else {
    showStep('catalog');
  }
})();
