import { createClient } from '@supabase/supabase-js';

const app = document.querySelector('#app');
const url = __SUPABASE_URL__;
const key = __SUPABASE_PUBLISHABLE_KEY__;
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const labels = { pendiente_revision: 'Pendiente de revisión', pendiente_autorizacion: 'Pendiente de autorización', pendiente_despacho: 'Pendiente de despacho', despacho_parcial: 'Despacho parcial', despachada: 'Despachada', rechazada_cierre_pendiente: 'Rechazada · cierre pendiente', rechazada_cerrada: 'Rechazada y cerrada' };
let client;
let profile;
let records = [];
let section = 'resumen';

function message(text, error = false) {
  const el = document.querySelector('#message');
  if (el) { el.textContent = text; el.style.color = error ? '#b82c3d' : '#16834a'; }
}

function loginScreen() {
  app.innerHTML = `<main style="max-width:450px;margin:9vh auto"><div class="panel"><div class="eyebrow">RED INTELFON · GUATEMALA</div><h1>Despachos RED</h1><p>Inicia sesión con tu usuario autorizado.</p><form id="login"><label>Correo electrónico<input name="email" type="email" required autocomplete="username" style="display:block;width:100%;margin:8px 0 16px"></label><label>Contraseña<input name="password" type="password" required autocomplete="current-password" style="display:block;width:100%;margin:8px 0 16px"></label><button class="btn" type="submit">Ingresar</button></form><p id="message" role="alert"></p></div></main>`;
  document.querySelector('#login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = e.currentTarget.querySelector('button');
    const data = new FormData(e.currentTarget);
    button.disabled = true;
    const { error } = await client.auth.signInWithPassword({ email: String(data.get('email')).trim(), password: String(data.get('password')) });
    button.disabled = false;
    if (error) message('No se pudo iniciar sesión. Verifica tus datos e inténtalo de nuevo.', true);
    else await loadSession();
  });
}

async function loadSession() {
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) { loginScreen(); return; }
  const result = await client.from('perfiles').select('id,nombre_completo,rol,pais,activo').eq('id', user.id).maybeSingle();
  if (result.error || !result.data?.activo) {
    await client.auth.signOut();
    loginScreen();
    message('Tu perfil no está disponible o está inactivo. Contacta al administrador.', true);
    return;
  }
  profile = result.data;
  await refresh();
}

async function refresh() {
  const { data, error } = await client.from('solicitudes').select('*, solicitud_articulos(*)').order('fecha_solicitud', { ascending: false });
  if (error) { render(); message('No fue posible cargar las solicitudes: ' + error.message, true); return; }
  records = data || [];
  render();
}

function table(list) {
  if (!list.length) return '<div class="empty">No hay solicitudes para mostrar.</div>';
  return `<div class="tablewrap"><table><thead><tr><th>STR</th><th>Cliente</th><th>Fecha</th><th>Estado</th><th></th></tr></thead><tbody>${list.map((r) => `<tr><td><strong>#${escapeHtml(r.numero_documento)}</strong></td><td>${escapeHtml(r.nombre_cliente)}</td><td>${escapeHtml(new Date(r.fecha_solicitud).toLocaleDateString('es-GT'))}</td><td>${escapeHtml(labels[r.estado_proceso] || r.estado_proceso)}</td><td><button class="textbtn" data-detail="${escapeHtml(r.id)}">Ver detalle</button></td></tr>`).join('')}</tbody></table></div>`;
}

function render() {
  const titles = { resumen: 'Resumen general', autorizaciones: 'Autorizaciones', bodega: 'Bandeja de bodega', solicitudes: 'Solicitudes', historial: 'Historial' };
  const visible = section === 'autorizaciones' ? records.filter((r) => r.estado_proceso === 'pendiente_autorizacion') : section === 'bodega' ? records.filter((r) => ['pendiente_despacho', 'despacho_parcial'].includes(r.estado_proceso)) : records;
  app.innerHTML = `<aside><div class="brand"><b>RED</b> DESPACHOS</div><div class="sub">CONTROL DE SOLICITUDES</div><div class="nav">${Object.entries(titles).map(([id, title]) => `<button data-page="${id}" class="${id === section ? 'active' : ''}">${escapeHtml(title)}</button>`).join('')}</div><div class="sidebottom">RED INTELFON · ${escapeHtml(profile.pais)}<br>Integración con SAP pendiente</div></aside><div class="wrap"><header><div class="header-title">Gestión de despachos <span class="pill">${escapeHtml(profile.pais)}</span></div><div class="role">${escapeHtml(profile.nombre_completo)} · ${escapeHtml(profile.rol)} <button id="logout" class="btn ghost">Salir</button></div></header><main><div class="top"><div><div class="eyebrow">Panel de operaciones</div><h1>${escapeHtml(titles[section])}</h1><p>Información consultada en Supabase.</p></div><div class="demo">SAP / SAN aún no está conectado</div></div><p id="message" role="alert"></p><div id="body"></div></main></div><div id="overlay" class="overlay"><div class="modal" id="modal"></div></div>`;
  const body = document.querySelector('#body');
  if (section === 'historial') { loadHistory(body); }
  else {
    const cards = section === 'resumen' ? `<div class="cards">${[['Por autorizar','pendiente_autorizacion'],['Para despacho','pendiente_despacho'],['Despachadas','despachada'],['Rechazo pendiente de cierre','rechazada_cierre_pendiente']].map(([title,status]) => `<div class="card"><div class="label">${title}</div><div class="number">${records.filter((r) => r.estado_proceso === status).length}</div></div>`).join('')}</div>` : '';
    body.innerHTML = `${cards}<div class="panel"><div class="panelhead"><h2>Solicitudes</h2><div class="filters"><input id="search" placeholder="Buscar por STR o cliente"><select id="filter"><option value="">Todos los estados</option>${Object.entries(labels).map(([id,label]) => `<option value="${id}">${label}</option>`).join('')}</select></div></div><div id="rows">${table(visible)}</div></div>`;
    const update = () => { const term = document.querySelector('#search').value.toLowerCase(); const status = document.querySelector('#filter').value; document.querySelector('#rows').innerHTML = table(visible.filter((r) => `${r.numero_documento} ${r.nombre_cliente}`.toLowerCase().includes(term) && (!status || r.estado_proceso === status))); };
    document.querySelector('#search').oninput = update;
    document.querySelector('#filter').onchange = update;
  }
  document.querySelector('#logout').onclick = async () => { await client.auth.signOut(); profile = null; records = []; loginScreen(); };
}

async function loadHistory(target) {
  const { data, error } = await client.from('solicitud_historial').select('evento,detalle,creado_en,solicitudes(numero_documento)').order('creado_en', { ascending: false }).limit(100);
  if (!target.isConnected) return;
  if (error) { target.innerHTML = '<div class="panel">No fue posible cargar el historial.</div>'; return; }
  target.innerHTML = `<div class="panel"><h2>Historial de movimientos</h2>${data.length ? `<div class="tablewrap"><table><thead><tr><th>STR</th><th>Evento</th><th>Detalle</th><th>Fecha</th></tr></thead><tbody>${data.map((e) => `<tr><td>${escapeHtml(e.solicitudes?.numero_documento)}</td><td>${escapeHtml(e.evento)}</td><td>${escapeHtml(e.detalle)}</td><td>${escapeHtml(new Date(e.creado_en).toLocaleString('es-GT'))}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No hay movimientos registrados.</div>'}</div>`;
}

function detail(id) {
  const r = records.find((x) => x.id === id);
  if (!r) return;
  const canDecide = profile.rol === 'autorizador' && r.estado_proceso === 'pendiente_autorizacion';
  document.querySelector('#modal').innerHTML = `<div class="modalhead"><div><div class="eyebrow">Detalle de solicitud</div><h1>STR #${escapeHtml(r.numero_documento)}</h1><p>${escapeHtml(r.nombre_cliente)}</p></div><button class="close" id="close">×</button></div><p>${escapeHtml(labels[r.estado_proceso] || r.estado_proceso)}</p><h2>Artículos solicitados</h2>${r.solicitud_articulos?.length ? `<div class="tablewrap"><table><thead><tr><th>Código</th><th>Descripción</th><th>Condición</th><th>Cantidad</th></tr></thead><tbody>${r.solicitud_articulos.map((i) => `<tr><td>${escapeHtml(i.codigo_articulo)}</td><td>${escapeHtml(i.descripcion)}</td><td>${escapeHtml(i.condicion)}</td><td>${escapeHtml(i.cantidad_solicitada)}</td></tr>`).join('')}</tbody></table></div>` : '<p>No hay artículos registrados.</p>'}${canDecide ? '<div class="actions"><textarea id="reason" placeholder="Observaciones o motivo de rechazo (obligatorio para rechazar)"></textarea><button class="btn green" data-decision="aprobada">Procede · Autorizar</button><button class="btn red" data-decision="rechazada">No procede · Rechazar</button></div><p id="modal-error" role="alert"></p>' : ''}<div class="notice">El despacho y el cierre en SAP aún no están integrados.</div>`;
  document.querySelector('#overlay').classList.add('show');
  document.querySelector('#close').onclick = () => document.querySelector('#overlay').classList.remove('show');
  document.querySelectorAll('[data-decision]').forEach((button) => button.onclick = async () => {
    const reason = document.querySelector('#reason').value.trim();
    if (button.dataset.decision === 'rechazada' && !reason) { document.querySelector('#modal-error').textContent = 'Indica el motivo del rechazo.'; return; }
    document.querySelectorAll('[data-decision]').forEach((b) => { b.disabled = true; });
    const { error } = await client.rpc('resolver_solicitud', { p_solicitud_id: r.id, p_decision: button.dataset.decision, p_motivo: reason || null });
    if (error) { document.querySelector('#modal-error').textContent = 'No se pudo registrar la decisión: ' + error.message; document.querySelectorAll('[data-decision]').forEach((b) => { b.disabled = false; }); return; }
    await refresh();
    message('Decisión registrada correctamente.');
  });
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.page) { section = button.dataset.page; render(); }
  if (button.dataset.detail) detail(button.dataset.detail);
});

if (!url || !key || !/^https:\/\/[^/]+\.supabase\.co\/?$/.test(url) || key.startsWith('sb_secret_') || key.startsWith('service_role')) {
  app.innerHTML = '<main><div class="panel"><h1>Falta configurar Supabase</h1><p>Revisa SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY en el archivo .env. Usa únicamente la clave publicable y reinicia el servidor.</p></div></main>';
} else {
  client = createClient(url, key);
  loadSession();
}
