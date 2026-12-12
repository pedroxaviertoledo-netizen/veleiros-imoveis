/* =========================================================
   VELEIROS IMÓVEIS — aplicação (roteamento por #hash, sem build)
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $('#app');

  // ---------- formatação ----------
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const money = (n) => brl.format(Number(n) || 0);
  const num = (n) => new Intl.NumberFormat('pt-BR').format(Number(n) || 0);
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const digits = (s) => String(s || '').replace(/\D/g, '');
  const qsClean = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)).toString();
  const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const PRAIA = ['Pontal do Paraná', 'Matinhos', 'Guaratuba', 'Ilha do Mel', 'Guaraqueçaba'];
  const TIPOS = { casa: 'Casa', apartamento: 'Apartamento', cobertura: 'Cobertura', sobrado: 'Sobrado', terreno: 'Terreno', comercial: 'Comercial', chacara: 'Chácara', galpao: 'Galpão' };
  const FIN = { venda: 'Venda', aluguel: 'Locação' };
  const STATUS = { disponivel: 'Disponível', reservado: 'Reservado', vendido: 'Vendido', alugado: 'Alugado' };
  const CARACTERISTICAS = ['Piscina', 'Churrasqueira', 'Varanda', 'Varanda gourmet', 'Quintal', 'Edícula', 'Mobiliado', 'Semimobiliado', 'Armários embutidos', 'Ar-condicionado', 'Elevador social', 'Andar alto', 'Vista para o mar', 'Sobrado', 'Casa térrea', 'Closet', 'Energia solar', 'Salão de festas', 'Portaria 24h', 'Condomínio fechado', 'Aceita pet'];

  // ---------- ícones ----------
  const IC = {
    bed: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
    bath: '<path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.7 3 4 3.7 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/><path d="M2 12h20"/><path d="M7 19v2"/><path d="M17 19v2"/>',
    car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10l-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    area: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    cols: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    sign: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    digital: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
    calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8"/><path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>',
    scale: '<path d="m16 16 3-8 3 8c-.9.7-1.9 1-3 1s-2.1-.3-3-1Z"/><path d="m2 16 3-8 3 8c-.9.7-1.9 1-3 1s-2.1-.3-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    broadcast: '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>',
    home: '<path d="M3 10 12 3l9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-9 5.7a2 2 0 0 1-2 0L2 7"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    edit: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>', upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M9.9 4.2A10 10 0 0 1 12 4c7 0 10 8 10 8a13 13 0 0 1-1.7 2.7"/><path d="M6.6 6.6A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="m2 2 20 20"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    filter: '<path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/>',
    wa: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
    store: '<path d="m2 7 2-4h16l2 4"/><path d="M4 7v13h16V7"/><path d="M2 7h20"/><path d="M9 20v-6h6v6"/>',
    trees: '<path d="M8 19V9"/><path d="M8 3 4 11h8z"/><path d="M17 19v-6"/><path d="m17 7-3 6h6z"/><path d="M3 21h18"/>',
    umbrella: '<path d="M22 12a10 10 0 0 0-20 0z"/><path d="M12 12v8a2 2 0 0 0 4 0"/><path d="M12 2v1"/>',
    dollar: '<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    hand: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  };
  const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;

  // ---------- favoritos e comparação (no navegador do visitante) ----------
  const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  let favs = new Set(ls.get('vel_favs', []));
  let cmp = ls.get('vel_cmp', []);
  const saveFavs = () => { ls.set('vel_favs', [...favs]); updateBadges(); };
  function toggleFav(id) { favs.has(id) ? favs.delete(id) : favs.add(id); saveFavs(); toast(favs.has(id) ? 'Imóvel salvo nos favoritos.' : 'Removido dos favoritos.'); return favs.has(id); }
  function toggleCmp(id) {
    if (cmp.includes(id)) cmp = cmp.filter((x) => x !== id);
    else { if (cmp.length >= 3) { toast('Compare até 3 imóveis por vez.', 'err'); return false; } cmp.push(id); }
    ls.set('vel_cmp', cmp); renderCmpBar(); return cmp.includes(id);
  }
  function updateBadges() { const b = $('#fav-count'); b.textContent = favs.size || ''; b.classList.toggle('show', favs.size > 0); }

  // ---------- consultas ----------
  const C = () => DB.config;
  const publicados = () => DB.imoveis.filter((i) => i.publicado !== false);
  const byId = (id) => DB.imoveis.find((i) => String(i.id).toLowerCase() === String(id).toLowerCase());
  const corretorDe = (im) => DB.equipe.find((p) => p.id === im.corretor) || DB.equipe[0] || { nome: 'Atendimento Veleiros', whatsapp: C().whatsapp, telefone: C().telefones[0] };
  const fotoUrl = (f) => f || PLACEHOLDER;
  const cover = (im) => fotoUrl((im.fotos || [])[0]);
  const loc = (im) => [im.bairro, im.cidade].filter(Boolean).join(', ');
  const priceTxt = (im) => (Number(im.preco) > 0 ? money(im.preco) : 'Consulte');
  const priceHtml = (im) => Number(im.preco) > 0 ? `${money(im.preco)}${im.finalidade === 'aluguel' ? '<small>/mês</small>' : ''}` : 'Sob consulta';
  const waLink = (numero, texto) => `https://wa.me/${digits(numero || C().whatsapp)}?text=${encodeURIComponent(texto)}`;
  const siteUrl = () => location.href.split('#')[0];
  const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#E9E6DF"/><g fill="none" stroke="#111" stroke-opacity=".18" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M195 90v105"/><path d="M185 100c-20 22-30 48-35 75h35z"/><path d="M208 105c18 17 30 40 35 70h-35z"/><path d="M140 205c20 11 100 11 120 0"/></g></svg>');

  function filtrar(f) {
    const q = norm(f.q);
    const cod = digits(f.q);
    return publicados().filter((i) =>
      (!f.f || i.finalidade === f.f) && (!f.tipo || i.tipo === f.tipo) && (!f.l || i.lancamento) &&
      (!f.bairro || norm(i.bairro) === norm(f.bairro)) && (!f.cidade || norm(i.cidade) === norm(f.cidade)) &&
      (i.quartos || 0) >= (+f.quartos || 0) && (i.banheiros || 0) >= (+f.banheiros || 0) && (i.vagas || 0) >= (+f.vagas || 0) &&
      (!f.min || Number(i.preco) >= Number(f.min)) && (!f.max || Number(i.preco) <= Number(f.max)) &&
      (!f.area || Number(i.area) >= Number(f.area)) &&
      (!f.praia || PRAIA.includes(i.cidade) || (i.caracteristicas || []).includes('Vista para o mar')) && (!f.fin || i.aceita_financiamento) && (!f.perm || i.aceita_permuta) &&
      (!f.car || f.car.split(',').every((c) => (i.caracteristicas || []).includes(c))) &&
      (!q || (cod.length >= 3 && digits(i.id).includes(cod)) || norm(`${i.id} ${i.titulo} ${i.bairro} ${i.cidade} ${i.endereco} ${i.descricao} ${TIPOS[i.tipo] || ''} ${(i.caracteristicas || []).join(' ')}`).includes(q))
    );
  }
  const ordenar = (list, ord) => {
    const fn = { menor: (a, b) => a.preco - b.preco, maior: (a, b) => b.preco - a.preco, area: (a, b) => (b.area || 0) - (a.area || 0) }[ord] || ((a, b) => String(b.criado || '').localeCompare(String(a.criado || '')));
    return [...list].sort(fn);
  };
  const bairros = () => [...new Set(publicados().map((i) => i.bairro).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
  const cidades = () => [...new Set(publicados().map((i) => i.cidade).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));

  // ---------- componentes ----------
  function card(im, i = 0) {
    const fav = favs.has(im.id);
    const link = `#/imovel/${encodeURIComponent(im.id)}`;
    const sp = [im.area ? `${num(im.area)} m²` : '', im.quartos ? `${im.quartos} quarto${im.quartos > 1 ? 's' : ''}` : '', im.banheiros ? `${im.banheiros} banh.` : '', im.vagas ? `${im.vagas} vaga${im.vagas > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
    return `<article class="card reveal" style="--d:${(i % 2) * 0.08}s">
      <a class="card-media" href="${link}" tabindex="-1"><img src="${esc(cover(im))}" alt="${esc(im.titulo)}" loading="lazy" onerror="this.src='${PLACEHOLDER}'"><span class="card-view">Ver imóvel ${ic('arrow')}</span></a>
      <div class="card-tags"><span class="pill">${im.finalidade === 'venda' ? 'Venda' : 'Locação'}</span>${im.lancamento ? '<span class="pill pill-light">Lançamento</span>' : ''}${im.status && im.status !== 'disponivel' ? `<span class="pill pill-light">${STATUS[im.status]}</span>` : ''}</div>
      <button class="card-btn heart ${fav ? 'on' : ''}" data-fav="${esc(im.id)}" aria-label="Favoritar" aria-pressed="${fav}">${ic('heart')}</button>
      <a class="card-body" href="${link}">
        <div class="card-row"><span class="card-loc">${esc(im.bairro ? im.bairro + ', ' : '')}${esc(im.cidade)}</span><span class="card-code">${esc(im.id)}</span></div>
        <h3 class="card-title">${esc(im.titulo)}</h3>
        <div class="card-row"><span class="card-price">${priceHtml(im)}</span><span class="card-spec">${sp}</span></div>
      </a>
    </article>`;
  }
  const empty = (t, p, extra = '') => `<div class="empty"><div class="empty-ic">${ic('home')}</div><h3>${t}</h3><p>${p}</p>${extra}</div>`;
  const opt = (obj, sel, first) => (first ? `<option value="">${first}</option>` : '') + Object.entries(obj).map(([v, l]) => `<option value="${esc(v)}" ${String(sel) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const optList = (arr, sel, first) => (first ? `<option value="">${first}</option>` : '') + arr.map((v) => `<option ${norm(sel) === norm(v) ? 'selected' : ''}>${esc(v)}</option>`).join('');

  // ---------- modal / toast ----------
  const modal = $('#modal');
  function openModal(html, cls = '') {
    $('.modal-content', modal).innerHTML = html; modal.className = 'modal open ' + cls; modal.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock');
    setTimeout(() => $('input,select,textarea,button:not(.modal-x)', modal)?.focus(), 60);
    return $('.modal-content', modal);
  }
  function closeModal() { modal.className = 'modal'; modal.setAttribute('aria-hidden', 'true'); document.body.classList.remove('lock'); }
  modal.addEventListener('click', (e) => { if (e.target === modal || e.target.closest('.modal-x') || e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });
  function toast(msg, type = 'ok') {
    const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg; $('#toasts').append(t);
    setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3700);
  }

  // ---------- revelar ao rolar ----------
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
  const reveal = () => $$('.reveal:not(.in)').forEach((el) => (io ? io.observe(el) : el.classList.add('in')));

  // ---------- barra de comparação ----------
  function renderCmpBar() {
    let bar = $('#cmp-bar');
    if (!cmp.length || location.hash.startsWith('#/comparar') || location.hash.startsWith('#/corretor')) { bar?.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'cmp-bar'; bar.className = 'cmp-bar'; document.body.append(bar); }
    const ims = cmp.map(byId).filter(Boolean);
    bar.innerHTML = `<div class="cmp-thumbs">${ims.map((i) => `<img src="${esc(cover(i))}" alt="">`).join('')}</div><span><b>${ims.length}</b> de 3 para comparar</span><a class="btn btn-gold btn-sm" href="#/comparar">Comparar</a><button class="icon-btn sm" data-cmp-clear aria-label="Limpar">${ic('x')}</button>`;
  }

  // =========================================================
  //  PÁGINAS
  // =========================================================
  const HERO = 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=2200&q=80';

  function splitWords(t, start = 0) { return t.split(' ').map((w, k) => `<span class="w"><span style="--i:${k + start}">${esc(w)}</span></span>`).join(' '); }
  function hoodsHtml(bs) {
    const item = (b) => { const n = publicados().filter((i) => i.bairro === b).length; return `<a class="hood" href="#/imoveis?bairro=${encodeURIComponent(b)}"><span>${esc(b)}</span><small>${n} imóve${n === 1 ? 'l' : 'is'}</small></a>`; };
    if (bs.length < 5) return `<div class="hoods reveal">${bs.map(item).join('')}</div>`;
    return `<div class="hoods-marquee reveal" style="--dur:${bs.length * 5}s"><div class="hoods">${bs.map(item).join('')}${bs.map(item).join('').replace(/<a /g, '<a tabindex="-1" aria-hidden="true" ')}</div></div>`;
  }
  function countUp(root = document) {
    $$('[data-count]', root).forEach((el) => {
      const go = () => { const end = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now(), dur = 1400;
        const tick = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = num(Math.round(end * e)) + suf; if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || !io) { el.textContent = num(el.dataset.count) + (el.dataset.suffix || ''); return; }
      const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { go(); o.disconnect(); } }), { threshold: 0.1 }); o.observe(el);
    });
  }
  function pageHome() {
    const all = publicados();
    const dest = (all.filter((i) => i.destaque).length ? all.filter((i) => i.destaque) : all).slice(0, 6);
    const venda = ordenar(all.filter((i) => i.finalidade === 'venda'), '').slice(0, 6);
    const aluguel = ordenar(all.filter((i) => i.finalidade === 'aluguel'), '').slice(0, 6);
    const lugares = {}; all.forEach((i) => { (lugares[i.cidade] = lugares[i.cidade] || new Set()).add(i.bairro); });
    const lugarOpts = Object.keys(lugares).sort((a, b) => a.localeCompare(b, 'pt')).map((c) => `<optgroup label="${esc(c)}"><option value="c:${esc(c)}">${esc(c)} — todos</option>${[...lugares[c]].filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt')).map((b) => `<option value="b:${esc(b)}">${esc(b)}</option>`).join('')}</optgroup>`).join('');
    const catDefs = [['casa', 'Casas e sobrados', (i) => i.tipo === 'casa' || i.tipo === 'sobrado'], ['apartamento', 'Apartamentos', (i) => i.tipo === 'apartamento' || i.tipo === 'cobertura'], ['comercial', 'Comerciais', (i) => ['comercial', 'galpao'].includes(i.tipo)], ['terreno', 'Terrenos', (i) => i.tipo === 'terreno'], ['praia', 'Imóveis de praia', (i) => PRAIA.includes(i.cidade)]];
    const cats = catDefs.map(([k, l, fn]) => { const L = all.filter(fn); return { k, l, n: L.length, img: L[0] ? cover(L[0]) : '' }; }).filter((c) => c.n);
    const faq = [
      ['Como agendo uma visita?', 'Na página do imóvel, toque em “Agendar visita”, escolha o dia e o período e envie o pedido pelo WhatsApp. Um corretor confirma o horário com você.'],
      ['Posso financiar o imóvel?', 'Os imóveis marcados com “Aceita financiamento” podem ser comprados com crédito bancário. Use o simulador para ter uma ideia das parcelas e fale com a equipe para comparar as condições dos bancos.'],
      ['Como anuncio o meu imóvel com a Veleiros?', 'Preencha o formulário em “Anuncie seu imóvel” ou fale com a gente pelo WhatsApp. A equipe entra em contato para avaliar o imóvel e combinar a divulgação.'],
      ['Onde fica a Veleiros?', `${C().endereco}. Atendimento de segunda a sexta das 8h30 às 18h30 e aos sábados das 8h30 às 12h30.`],
    ];
    return `
    <section class="h4 ${C().fundo_home ? 'h4-img' : ''}">
      ${C().fundo_home ? `<div class="h4-bg" aria-hidden="true"><img src="${esc(C().fundo_home)}" alt="" fetchpriority="high" onerror="this.closest('.h4').classList.remove('h4-img'); this.parentNode.remove()"></div>` : ''}
      <div class="container">
        <div class="h4-top"><span class="kicker">Imobiliária em Paranaguá — ${esc(C().creci)}</span><span class="kicker hide-sm">Litoral do Paraná</span></div>
        <h1 class="h4-title"><span class="type" data-type="Seu novo lar|começa aqui."></span><span class="caret" aria-hidden="true"></span></h1>
        <div class="h4-bottom">
          <p class="h4-lead">Casas, apartamentos, terrenos e pontos comerciais para comprar ou alugar em Paranaguá e na região. Visita agendada online e atendimento do primeiro contato à chave na mão.</p>
          <div class="h4-stats"><div><b data-count="${all.filter((i) => i.finalidade === 'venda').length}">0</b><span>à venda</span></div><div><b data-count="${all.filter((i) => i.finalidade === 'aluguel').length}">0</b><span>para alugar</span></div></div>
        </div>
        <form class="s4" id="hero-search">
          <div class="s4-seg" role="tablist"><button type="button" class="on" data-fin="venda">Comprar</button><button type="button" data-fin="aluguel">Alugar</button></div>
          <label class="s4-f"><small>Tipo</small><select name="tipo">${opt(TIPOS, '', 'Todos os tipos')}</select></label>
          <label class="s4-f"><small>Local</small><select name="lugar"><option value="">Todos os bairros</option>${lugarOpts}</select></label>
          <label class="s4-f"><small>Valor</small><select name="faixa" id="faixa">${faixasHtml('venda')}</select></label>
          <button class="btn btn-ink s4-go" type="submit">Buscar ${ic('arrow')}</button>
        </form>
      </div>
    </section>

    ${dest.length ? `<section class="kb" id="kb" aria-roledescription="carrossel" aria-label="Imóveis em destaque">
      ${dest.map((im, k) => `<article class="kb-slide ${k ? '' : 'on'}" data-k="${k}" aria-hidden="${k ? 'true' : 'false'}">
        <img src="${esc(cover(im))}" alt="${esc(im.titulo)}" ${k ? 'loading="lazy"' : ''} onerror="this.src='${PLACEHOLDER}'">
        <div class="container kb-cap"><span class="kicker light">Destaque · ${im.finalidade === 'venda' ? 'Venda' : 'Locação'} · Cód. ${esc(im.id)}</span><h2>${esc(im.titulo)}</h2><p>${esc(im.bairro)}, ${esc(im.cidade)} — <b>${priceTxt(im)}${im.finalidade === 'aluguel' && +im.preco ? '/mês' : ''}</b></p><a class="btn btn-paper" href="#/imovel/${encodeURIComponent(im.id)}">Ver imóvel ${ic('arrow')}</a></div>
      </article>`).join('')}
      <div class="container kb-ui"><span class="kb-count"><b id="kb-i">01</b> / ${String(dest.length).padStart(2, '0')}</span><div class="kb-bar"><i id="kb-bar"></i></div><button class="kb-btn" data-kb="-1" aria-label="Anterior">${ic('left')}</button><button class="kb-btn" data-kb="1" aria-label="Próximo">${ic('right')}</button></div>
    </section>` : ''}

    <section class="section">
      <div class="container">
        <div class="sh reveal"><span class="sh-n">01</span><h2>Imóveis</h2><div class="tabs4" role="tablist"><button class="on" data-tab="venda">À venda</button><button data-tab="aluguel">Para alugar</button></div></div>
        <div class="grid g2" data-panel="venda">${venda.map(card).join('') || empty('Nenhum imóvel à venda', 'Fale com a equipe.')}</div>
        <div class="grid g2" data-panel="aluguel" hidden>${aluguel.map(card).join('') || empty('Nenhum imóvel para alugar', 'Fale com a equipe.')}</div>
        <div class="more"><a class="link-u" href="#/imoveis" id="more-link">Ver todos os imóveis ${ic('arrow')}</a></div>
      </div>
    </section>

    ${cats.length ? `<section class="section pt0">
      <div class="container">
        <div class="sh reveal"><span class="sh-n">02</span><h2>Explore por categoria</h2></div>
        <div class="rows" id="rows">${cats.map((c, n) => `<a class="row-l reveal" style="--d:${n * .05}s" href="#/imoveis?${c.k === 'praia' ? 'praia=1' : c.k === 'casa' ? 'tipo=casa' : 'tipo=' + c.k}" data-img="${esc(c.img)}"><span class="row-n">${String(n + 1).padStart(2, '0')}</span><span class="row-t">${esc(c.l)}</span><span class="row-c">${c.n} imóve${c.n === 1 ? 'l' : 'is'}</span><span class="row-a">${ic('arrow')}</span></a>`).join('')}</div>
        <div class="row-peek" id="row-peek" aria-hidden="true"><img alt=""></div>
      </div>
    </section>` : ''}

    <section class="section ink">
      <div class="container">
        <div class="sh reveal"><span class="sh-n">03</span><h2>Como funciona</h2></div>
        <div class="steps4">${[['Encontre', 'Filtre por tipo, bairro e valor, salve favoritos e compare até três imóveis lado a lado.'], ['Visite', 'Agende a visita pelo site, no dia e período que preferir. O corretor confirma com você.'], ['Negocie', 'Simulação de financiamento e assessoria jurídica gratuita para fechar com segurança.'], ['Assine', 'Contrato digital: a locação pode ser assinada de onde você estiver.']].map(([t, d], n) => `<div class="step4 reveal" style="--d:${n * .08}s"><span>${String(n + 1).padStart(2, '0')}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
      </div>
    </section>

    <section class="section">
      <div class="container calc4">
        <div class="reveal"><div class="sh"><span class="sh-n">04</span><h2>Quanto fica a parcela?</h2></div><p class="muted">Simule o financiamento nos sistemas SAC e Price e fale com um especialista da Veleiros para comparar as condições dos bancos.</p><a class="link-u" href="#/financiamento">Abrir o simulador completo ${ic('arrow')}</a></div>
        <div class="panel reveal">${simuladorHtml(450000)}</div>
      </div>
    </section>

    <section class="section pt0">
      <div class="container faq4">
        <div class="sh reveal"><span class="sh-n">05</span><h2>Perguntas frequentes</h2></div>
        <div>${faq.map(([q, a]) => `<details class="qa reveal"><summary>${esc(q)}<span aria-hidden="true"></span></summary><p>${esc(a)}</p></details>`).join('')}</div>
      </div>
    </section>

    <section class="cta4">
      <div class="container">
        <span class="kicker light">Proprietário</span>
        <h2><a href="#/anunciar">Anuncie seu imóvel <em>com a Veleiros</em> ${ic('arrow')}</a></h2>
        <div class="cta4-row"><a class="btn btn-paper" href="#/anunciar">Quero anunciar</a><a class="btn btn-line" href="#/contato?assunto=encomenda">Encomendar um imóvel</a></div>
      </div>
    </section>`;
  }
  function faixasHtml(fin) {
    const v = fin === 'aluguel'
      ? [['', 'Qualquer valor'], ['0-1500', 'Até R$ 1.500'], ['1500-2500', 'R$ 1.500 a 2.500'], ['2500-5000', 'R$ 2.500 a 5.000'], ['5000-', 'Acima de R$ 5.000']]
      : [['', 'Qualquer valor'], ['0-300000', 'Até R$ 300 mil'], ['300000-600000', 'R$ 300 a 600 mil'], ['600000-1000000', 'R$ 600 mil a 1 milhão'], ['1000000-', 'Acima de R$ 1 milhão']];
    return v.map(([k, l]) => `<option value="${k}">${l}</option>`).join('');
  }
  let kbTimer = null;
  function mountHome() {
    countUp();
    // título digitando
    const t = $('.type'); if (t) {
      const lines = t.dataset.type.split('|');
      if (reduceMotion()) t.innerHTML = lines.map(esc).join('<br>');
      else { let li = 0, ci = 0; const tick = () => { if (!document.body.contains(t)) return; if (li >= lines.length) return; ci++; t.innerHTML = lines.slice(0, li).map(esc).join('<br>') + (li ? '<br>' : '') + esc(lines[li].slice(0, ci)); if (ci >= lines[li].length) { li++; ci = 0; setTimeout(tick, 380); } else setTimeout(tick, 55 + Math.random() * 45); }; setTimeout(tick, 350); }
    }
    // busca
    let fin = 'venda';
    const f = $('#hero-search');
    $$('.s4-seg button', f).forEach((b) => b.addEventListener('click', () => { fin = b.dataset.fin; $$('.s4-seg button', f).forEach((x) => x.classList.toggle('on', x === b)); $('#faixa').innerHTML = faixasHtml(fin); }));
    f.addEventListener('submit', (e) => {
      e.preventDefault(); const d = new FormData(f); const p = new URLSearchParams({ f: fin });
      if (d.get('tipo')) p.set('tipo', d.get('tipo'));
      const lg = d.get('lugar') || ''; if (lg.startsWith('c:')) p.set('cidade', lg.slice(2)); if (lg.startsWith('b:')) p.set('bairro', lg.slice(2));
      const [mn, mx] = (d.get('faixa') || '').split('-'); if (mn) p.set('min', mn); if (mx) p.set('max', mx);
      location.hash = '#/imoveis?' + p;
    });
    // abas venda / aluguel
    $$('.tabs4 button').forEach((b) => b.addEventListener('click', () => {
      $$('.tabs4 button').forEach((x) => x.classList.toggle('on', x === b));
      $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.tab; if (!p.hidden) { $$('.reveal', p).forEach((r) => r.classList.remove('in')); requestAnimationFrame(reveal); } });
      $('#more-link').href = '#/imoveis?f=' + b.dataset.tab;
    }));
    // carrossel com zoom lento
    const kb = $('#kb'); clearInterval(kbTimer);
    if (kb) {
      const S = $$('.kb-slide', kb); let k = 0; const DUR = 6500;
      const go = (n) => { S[k].classList.remove('on'); S[k].setAttribute('aria-hidden', 'true'); k = (n + S.length) % S.length; S[k].classList.add('on'); S[k].setAttribute('aria-hidden', 'false'); $('#kb-i').textContent = String(k + 1).padStart(2, '0'); const bar = $('#kb-bar'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; };
      const start = () => { clearInterval(kbTimer); if (!reduceMotion()) kbTimer = setInterval(() => { if (!document.body.contains(kb)) return clearInterval(kbTimer); go(k + 1); }, DUR); };
      $$('[data-kb]', kb).forEach((b) => b.addEventListener('click', () => { go(k + +b.dataset.kb); start(); }));
      let x0 = null; kb.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
      kb.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { go(k + (dx < 0 ? 1 : -1)); start(); } x0 = null; });
      kb.style.setProperty('--kb-dur', DUR + 'ms'); start();
    }
    // imagem que acompanha o mouse nas categorias
    const peek = $('#row-peek');
    if (peek && matchMedia('(hover: hover)').matches) {
      $$('.row-l').forEach((r) => {
        r.addEventListener('mouseenter', () => { if (r.dataset.img) { $('img', peek).src = r.dataset.img; peek.classList.add('on'); } });
        r.addEventListener('mouseleave', () => peek.classList.remove('on'));
        r.addEventListener('mousemove', (e) => { peek.style.transform = `translate(${e.clientX + 24}px, ${e.clientY - 110}px)`; });
      });
    }
    mountSimulador();
  }
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pageSobre() {
    const c = C();
    return `<section class="page-head"><div class="container"><nav class="crumbs"><a href="#/">Início</a><span>/</span><span>Sobre nós</span></nav><h1>Sobre a Veleiros Imóveis</h1><p class="lead-muted">Imobiliária de Paranaguá – PR (${esc(c.creci)}), com atendimento na Costeira para quem quer comprar, vender ou alugar em Paranaguá e no litoral do Paraná.</p></div></section>
    <section class="section pt-sm"><div class="container fin-layout">
      <div class="panel"><h2 class="h3">Como trabalhamos</h2>
        <div class="adv2 adv2-col">${[['cal', 'Agendamento de visita online', 'Escolha o melhor dia e horário pelo site.'], ['sign', 'Contrato digital', 'Locação assinada de onde você estiver.'], ['calc', 'Simulador de financiamento', 'Calcule as parcelas e conte com nossa assessoria.'], ['scale', 'Assessoria jurídica gratuita', 'Análise de documentos e contratos sem custo.'], ['broadcast', 'Divulgação em vários portais', 'Seu imóvel anunciado nos principais portais.']].map(([i, t, d]) => `<div class="adv2-item"><div class="adv2-ic">${ic(i)}</div><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')}</div>
      </div>
      <aside class="fin-side">
        <div class="panel"><h3>${ic('pin')} Endereço</h3><p class="muted">${esc(c.endereco)}</p></div>
        <div class="panel"><h3>${ic('clock')} Horário</h3><ul class="costs">${c.horarios.map(([d, h]) => `<li><span>${esc(d)}</span><b>${esc(h)}</b></li>`).join('')}</ul></div>
        <a class="btn btn-navy btn-block" href="#/contato">Fale conosco</a>
      </aside>
    </div></section>`;
  }

  // ---------- catálogo ----------
  function pageImoveis(p) {
    const f = Object.fromEntries(p);
    const list = ordenar(filtrar(f), f.ord);
    const titulo = f.praia ? 'Imóveis de praia' : f.l ? 'Lançamentos' : f.f === 'venda' ? 'Imóveis à venda' : f.f === 'aluguel' ? 'Imóveis para alugar' : 'Todos os imóveis';
    const carSel = (f.car || '').split(',').filter(Boolean);
    const ativos = ['tipo', 'bairro', 'cidade', 'quartos', 'banheiros', 'vagas', 'min', 'max', 'area', 'fin', 'perm', 'car', 'q', 'l', 'praia'].filter((k) => f[k]).length;
    const n = (k, label) => `<div class="field"><label>${label}</label><div class="pills" data-pill="${k}">${['', '1', '2', '3', '4'].map((v) => `<button type="button" class="${String(f[k] || '') === v ? 'on' : ''}" data-v="${v}">${v ? v + '+' : 'Todos'}</button>`).join('')}</div></div>`;
    return `
    <section class="page-head"><div class="container">
      <nav class="crumbs"><a href="#/">Início</a><span>/</span><span>${titulo}</span></nav>
      <h1>${titulo}</h1>
      <div class="seg seg-page">${[['', 'Todos'], ['venda', 'Comprar'], ['aluguel', 'Alugar']].map(([v, l]) => `<a class="${(f.f || '') === v && !f.l ? 'on' : ''}" href="#/imoveis?${qsClean({ ...f, f: v, l: '' })}">${l}</a>`).join('')}<a class="${f.l ? 'on' : ''}" href="#/imoveis?l=1">Lançamentos</a></div>
    </div></section>
    <section class="section pt-sm"><div class="container catalog">
      <aside class="filters" id="filters">
        <div class="filters-head"><h3>Filtrar</h3><button class="icon-btn sm filters-close" data-close-filters aria-label="Fechar">${ic('x')}</button></div>
        <form id="filter-form" class="form">
          <div class="field"><label>Endereço, palavra ou código</label><div class="input-ic">${ic('search')}<input name="q" value="${esc(f.q || '')}" placeholder="Ex.: 8871"></div></div>
          <div class="field"><label>Tipo</label><select name="tipo">${opt(TIPOS, f.tipo, 'Todos')}</select></div>
          <div class="row2"><div class="field"><label>Cidade</label><select name="cidade">${optList(cidades(), f.cidade, 'Todas')}</select></div><div class="field"><label>Bairro</label><select name="bairro">${optList(bairros(), f.bairro, 'Todos')}</select></div></div>
          <div class="field"><label>Valor ${f.f === 'aluguel' ? '(aluguel)' : ''}</label><div class="row2"><input name="min" inputmode="numeric" placeholder="Mínimo" value="${esc(f.min || '')}"><input name="max" inputmode="numeric" placeholder="Máximo" value="${esc(f.max || '')}"></div></div>
          <div class="field"><label>Área útil mínima (m²)</label><input name="area" inputmode="numeric" value="${esc(f.area || '')}"></div>
          ${n('quartos', 'Quartos')}${n('banheiros', 'Banheiros')}${n('vagas', 'Vagas')}
          <div class="field"><label>Condições</label>
            <label class="check"><input type="checkbox" name="fin" value="1" ${f.fin ? 'checked' : ''}> Aceita financiamento</label>
            <label class="check"><input type="checkbox" name="perm" value="1" ${f.perm ? 'checked' : ''}> Aceita permuta</label></div>
          <details class="field" ${carSel.length ? 'open' : ''}><summary>Características ${carSel.length ? `(${carSel.length})` : ''}</summary><div class="chips-check">${CARACTERISTICAS.map((c) => `<label><input type="checkbox" name="car" value="${esc(c)}" ${carSel.includes(c) ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}</div></details>
          <input type="hidden" name="f" value="${esc(f.f || '')}"><input type="hidden" name="l" value="${esc(f.l || '')}"><input type="hidden" name="praia" value="${esc(f.praia || '')}"><input type="hidden" name="ord" value="${esc(f.ord || '')}">
          <div class="filters-actions"><a class="btn btn-ghost" href="#/imoveis${f.f ? '?f=' + f.f : ''}">Limpar</a><button class="btn btn-navy" type="submit">Ver ${list.length} imóve${list.length === 1 ? 'l' : 'is'}</button></div>
        </form>
      </aside>
      <div>
        <div class="results-bar">
          <button class="btn btn-ghost btn-sm filters-open" data-open-filters>${ic('filter')} Filtros${ativos ? ` (${ativos})` : ''}</button>
          <span class="muted">${list.length} imóve${list.length === 1 ? 'l encontrado' : 'is encontrados'}</span>
          <label class="sort">Ordenar <select id="ord">${opt({ '': 'Mais recentes', menor: 'Menor valor', maior: 'Maior valor', area: 'Maior área' }, f.ord || '')}</select></label>
        </div>
        <div class="grid grid-cat">${list.map(card).join('') || empty('Nenhum imóvel com esses filtros', 'Tente ampliar a busca ou encomende o imóvel ideal para a nossa equipe.', `<a class="btn btn-gold" href="#/contato?assunto=encomenda">Encomendar imóvel</a>`)}</div>
      </div>
    </div></section>`;
  }
  function mountImoveis(p) {
    const form = $('#filter-form'); const fl = $('#filters');
    const go = () => {
      const d = new FormData(form); const q = new URLSearchParams();
      for (const [k, v] of d) { if (k === 'car') continue; if (String(v).trim()) q.set(k, k === 'min' || k === 'max' || k === 'area' ? digits(v) : String(v).trim()); }
      const car = d.getAll('car'); if (car.length) q.set('car', car.join(','));
      $$('[data-pill]', form).forEach((g) => { const v = $('.on', g)?.dataset.v; if (v) q.set(g.dataset.pill, v); });
      location.hash = '#/imoveis?' + q;
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); document.body.classList.remove('lock'); go(); });
    $$('select, input[type=checkbox]', form).forEach((el) => el.addEventListener('change', () => { if (innerWidth > 960) go(); }));
    $$('[data-pill] button', form).forEach((b) => b.addEventListener('click', () => { $$('button', b.parentNode).forEach((x) => x.classList.toggle('on', x === b)); if (innerWidth > 960) go(); }));
    $('#ord').addEventListener('change', (e) => { form.ord.value = e.target.value; go(); });
    $('[data-open-filters]').addEventListener('click', () => { fl.classList.add('open'); document.body.classList.add('lock'); });
    $('[data-close-filters]').addEventListener('click', () => { fl.classList.remove('open'); document.body.classList.remove('lock'); });
  }

  // ---------- página do imóvel ----------
  function pageImovel(id) {
    const im = byId(id);
    if (!im || (im.publicado === false && !DB.user?.equipe)) return notFound('Imóvel não encontrado', 'Ele pode ter sido vendido, alugado ou retirado do site.');
    document.title = `${im.titulo} — Cód. ${im.id} · Veleiros Imóveis`;
    const fotos = (im.fotos || []).length ? im.fotos : [PLACEHOLDER];
    const ag = corretorDe(im);
    const total = im.finalidade === 'aluguel' ? (+im.preco || 0) + (+im.condominio || 0) + Math.round((+im.iptu || 0) / 12) : 0;
    const sim = publicados().filter((x) => x.id !== im.id && x.finalidade === im.finalidade && (x.tipo === im.tipo || x.bairro === im.bairro)).slice(0, 3);
    const msg = `Olá! Tenho interesse no imóvel ${im.id} — ${im.titulo} (${loc(im)}).\n${siteUrl()}#/imovel/${im.id}`;
    const n = fotos.length;
    return `
    <section class="container prop-top">
      <nav class="crumbs"><a href="#/">Início</a><span>/</span><a href="#/imoveis?f=${im.finalidade}">${im.finalidade === 'venda' ? 'Comprar' : 'Alugar'}</a><span>/</span><span>Cód. ${esc(im.id)}</span></nav>
      ${im.publicado === false ? '<div class="note warn">Este imóvel está <b>oculto</b> — só corretores conectados conseguem vê-lo.</div>' : ''}
      ${im.exemplo ? '<div class="note">Imóvel de exemplo para demonstração. A equipe pode removê-lo na Área do corretor.</div>' : ''}
      <div class="prop-head">
        <div><div class="prop-tags"><span class="tag ${im.finalidade === 'venda' ? 'tag-gold' : 'tag-navy'}">${FIN[im.finalidade]}</span><span class="tag tag-light">${TIPOS[im.tipo] || 'Imóvel'}</span>${im.lancamento ? '<span class="tag tag-light">Lançamento</span>' : ''}${im.status && im.status !== 'disponivel' ? `<span class="tag tag-dark">${STATUS[im.status]}</span>` : ''}</div>
          <h1>${esc(im.titulo)}</h1><p class="prop-loc">${ic('pin')} ${esc([im.endereco, loc(im)].filter(Boolean).join(' — '))}</p></div>
        <div class="prop-actions">
          <button class="btn btn-ghost btn-sm ${favs.has(im.id) ? 'on' : ''}" data-fav="${esc(im.id)}">${ic('heart')} <span>${favs.has(im.id) ? 'Salvo' : 'Salvar'}</span></button>
          <button class="btn btn-ghost btn-sm ${cmp.includes(im.id) ? 'on' : ''}" data-cmp="${esc(im.id)}">${ic('cols')} Comparar</button>
          <button class="btn btn-ghost btn-sm" data-share>${ic('share')} Compartilhar</button>
          ${DB.user?.equipe ? `<a class="btn btn-navy btn-sm" href="#/corretor/editar/${encodeURIComponent(im.id)}">${ic('edit')} Editar</a>` : ''}
        </div>
      </div>
      <div class="gallery g${Math.min(n, 5)}">${fotos.slice(0, 5).map((f, i) => `<button data-photo="${i}" aria-label="Ver foto ${i + 1}"><img src="${esc(fotoUrl(f))}" alt="${esc(im.titulo)} — foto ${i + 1}" ${i ? 'loading="lazy"' : ''} onerror="this.src='${PLACEHOLDER}'">${i === Math.min(n, 5) - 1 && n > 1 ? `<span class="g-more">${ic('eye')} ${n} fotos</span>` : ''}</button>`).join('')}</div>
    </section>
    <section class="container prop-layout">
      <div class="prop-main">
        <div class="spec-grid">
          ${[['area', im.area ? num(im.area) + ' m²' : null, 'Área útil'], ['bed', im.quartos || null, 'Quartos'], ['star', im.suites || null, 'Suítes'], ['bath', im.banheiros || null, 'Banheiros'], ['car', im.vagas || null, 'Vagas']].filter((x) => x[1]).map(([i, v, l]) => `<div class="spec">${ic(i)}<b>${v}</b><span>${l}</span></div>`).join('')}
        </div>
        <div class="block"><h2>Sobre o imóvel</h2><div class="prose">${esc(im.descricao || 'Entre em contato para mais informações sobre este imóvel.').split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('')}</div></div>
        ${(im.caracteristicas || []).length || im.aceita_financiamento || im.aceita_permuta ? `<div class="block"><h2>Características</h2><div class="feats">${[...(im.caracteristicas || []), ...(im.aceita_financiamento ? ['Aceita financiamento'] : []), ...(im.aceita_permuta ? ['Aceita permuta'] : [])].map((c) => `<span>${ic('check')} ${esc(c)}</span>`).join('')}</div></div>` : ''}
        ${im.lat && im.lng ? `<div class="block"><h2>Localização</h2><iframe class="map" loading="lazy" title="Mapa" src="https://www.openstreetmap.org/export/embed.html?bbox=${im.lng - 0.008}%2C${im.lat - 0.005}%2C${+im.lng + 0.008}%2C${+im.lat + 0.005}&layer=mapnik&marker=${im.lat}%2C${im.lng}"></iframe><p class="muted small">Localização aproximada. O endereço exato é informado no agendamento da visita.</p></div>` : ''}
        ${im.finalidade === 'venda' && +im.preco > 0 ? `<div class="block"><h2>Simule o financiamento</h2>${simuladorHtml(im.preco)}</div>` : ''}
      </div>
      <aside class="prop-side">
        <div class="panel price-panel">
          <span class="muted small">${im.finalidade === 'venda' ? 'Valor de venda' : 'Aluguel'}</span>
          <div class="big-price">${priceHtml(im)}</div>
          <ul class="costs">${im.condominio ? `<li><span>Condomínio</span><b>${money(im.condominio)}</b></li>` : ''}${im.iptu ? `<li><span>IPTU ${im.finalidade === 'aluguel' ? '(anual)' : ''}</span><b>${money(im.iptu)}</b></li>` : ''}${total ? `<li class="total"><span>Total mensal aprox.</span><b>${money(total)}</b></li>` : ''}</ul>
          <a class="btn btn-wa btn-block" data-interesse target="_blank" rel="noopener" href="${waLink(ag.whatsapp, msg)}">${ic('wa')} Tenho interesse</a>
          <button class="btn btn-navy btn-block" data-visita>${ic('cal')} Agendar visita</button>
          <p class="muted small center">Código do imóvel: <b>${esc(im.id)}</b></p>
        </div>
        <div class="panel agent">
          <div class="agent-row">${avatar(ag)}<div><b>${esc(ag.nome)}</b><span>${esc(ag.cargo || 'Corretor')}${ag.creci ? ' · ' + esc(ag.creci) : ''}</span></div></div>
          <div class="agent-links">${ag.telefone ? `<a class="btn btn-ghost btn-sm" href="tel:${digits(ag.telefone)}">${ic('phone')} Ligar</a>` : ''}${ag.email ? `<a class="btn btn-ghost btn-sm" href="mailto:${esc(ag.email)}?subject=${encodeURIComponent('Imóvel ' + im.id)}">${ic('mail')} E-mail</a>` : ''}</div>
        </div>
      </aside>
    </section>
    ${sim.length ? `<section class="section"><div class="container"><div class="sec-head"><div><span class="eyebrow">Você também pode gostar</span><h2>Imóveis parecidos</h2></div></div><div class="grid">${sim.map(card).join('')}</div></div></section>` : ''}
    <div class="mobile-cta"><div><small>${im.finalidade === 'venda' ? 'Venda' : 'Aluguel'}</small><b>${priceHtml(im)}</b></div><a class="btn btn-wa" data-interesse target="_blank" rel="noopener" href="${waLink(ag.whatsapp, msg)}">${ic('wa')} Interesse</a><button class="btn btn-navy" data-visita>${ic('cal')}</button></div>`;
  }
  function mountImovel(id) {
    const im = byId(id); if (!im) return;
    const fotos = (im.fotos || []).length ? im.fotos : [PLACEHOLDER];
    $$('[data-photo]').forEach((b) => b.addEventListener('click', () => lightbox(fotos, +b.dataset.photo, im.titulo)));
    $$('[data-visita]').forEach((b) => b.addEventListener('click', () => agendar(im)));
    $$('[data-interesse]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); interesse(im, a.href); }));
    $('[data-share]')?.addEventListener('click', async () => {
      const url = `${siteUrl()}#/imovel/${im.id}`;
      if (navigator.share) { try { await navigator.share({ title: im.titulo, url }); } catch {} }
      else { try { await navigator.clipboard.writeText(url); toast('Link copiado.'); } catch { prompt('Copie o link:', url); } }
    });
    mountSimulador();
  }
  function avatar(p, cls = '') {
    const ini = String(p.nome || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
    return p.foto ? `<img class="avatar ${cls}" src="${esc(p.foto)}" alt="">` : `<span class="avatar ${cls}">${esc(ini)}</span>`;
  }
  function lightbox(fotos, i, titulo) {
    const box = openModal(`<div class="lb"><img id="lb-img" alt=""><button class="lb-nav prev" aria-label="Anterior">${ic('left')}</button><button class="lb-nav next" aria-label="Próxima">${ic('right')}</button><div class="lb-count" id="lb-c"></div></div>`, 'modal-lb');
    const show = () => { $('#lb-img', box).src = fotoUrl(fotos[i]); $('#lb-img', box).alt = `${titulo} — foto ${i + 1}`; $('#lb-c', box).textContent = `${i + 1} / ${fotos.length}`; };
    const mv = (d) => { i = (i + d + fotos.length) % fotos.length; show(); };
    $('.prev', box).onclick = () => mv(-1); $('.next', box).onclick = () => mv(1);
    const key = (e) => { if (!modal.classList.contains('open')) return removeEventListener('keydown', key); if (e.key === 'ArrowLeft') mv(-1); if (e.key === 'ArrowRight') mv(1); };
    addEventListener('keydown', key);
    let x0 = null; box.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
    box.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) mv(dx < 0 ? 1 : -1); x0 = null; });
    show();
  }
  function interesse(im, href) {
    const box = openModal(`<h3>Tenho interesse</h3><p class="muted">Imóvel <b>${esc(im.id)}</b> — ${esc(im.titulo)}. Deixe seu contato e siga para o WhatsApp do corretor.</p>
      <form class="form" id="int-form"><div class="field"><label>Seu nome</label><input name="nome" required autocomplete="name"></div><div class="field"><label>Telefone / WhatsApp</label><input name="tel" required inputmode="tel" autocomplete="tel"></div>
      <button class="btn btn-wa btn-block" type="submit">${ic('wa')} Continuar no WhatsApp</button></form>`);
    $('#int-form', box).addEventListener('submit', (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); DB.contato('interesse', { nome: d.nome, tel: d.tel, imovel_id: im.id, msg: `Interesse no imóvel ${im.id}` }); window.open(href, '_blank', 'noopener'); closeModal(); toast('Recebemos seu interesse. Continue a conversa no WhatsApp.'); });
  }
  function agendar(im) {
    const ag = corretorDe(im);
    const min = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    const box = openModal(`<h3>Agendar visita</h3><p class="muted">Imóvel <b>${esc(im.id)}</b> — ${esc(im.titulo)}. O corretor confirma o horário com você.</p>
      <form class="form" id="vis-form">
        <div class="field"><label>Seu nome</label><input name="nome" required autocomplete="name"></div>
        <div class="field"><label>Telefone / WhatsApp</label><input name="tel" required inputmode="tel" autocomplete="tel"></div>
        <div class="row2"><div class="field"><label>Data</label><input type="date" name="data" min="${min}" required></div>
        <div class="field"><label>Período</label><select name="per"><option>Manhã (8h30–12h)</option><option>Tarde (13h30–18h)</option><option>Sábado de manhã</option></select></div></div>
        <div class="field"><label>Observação (opcional)</label><textarea name="obs" rows="2"></textarea></div>
        <button class="btn btn-wa btn-block" type="submit">${ic('wa')} Enviar pedido pelo WhatsApp</button>
      </form>`);
    $('#vis-form', box).addEventListener('submit', (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
      const data = new Date(d.data + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
      DB.contato('visita', { nome: d.nome, tel: d.tel, msg: `Visita: ${data}, ${d.per}${d.obs ? '. ' + d.obs : ''}`, imovel_id: im.id, dados: { data: d.data, periodo: d.per } });
      window.open(waLink(ag.whatsapp, `Olá! Gostaria de agendar uma visita.\n\nImóvel: ${im.id} — ${im.titulo}\nData: ${data}\nPeríodo: ${d.per}\nNome: ${d.nome}\nTelefone: ${d.tel}${d.obs ? '\nObs.: ' + d.obs : ''}`), '_blank', 'noopener');
      closeModal(); toast('Pedido de visita aberto no WhatsApp.');
    });
  }

  // ---------- simulador SAC / Price ----------
  function simuladorHtml(valor = 400000) {
    const taxa = C().taxa_juros_anual || 10.5;
    return `<div class="sim" data-sim>
      <div class="sim-form">
        <div class="field"><label>Valor do imóvel</label><input data-s="valor" inputmode="numeric" value="${num(valor)}"></div>
        <div class="field"><label>Entrada <output data-o="ent"></output></label><input type="range" data-s="ent" min="10" max="80" step="5" value="20"></div>
        <div class="field"><label>Prazo <output data-o="prazo"></output></label><input type="range" data-s="prazo" min="5" max="35" step="1" value="30"></div>
        <div class="field"><label>Juros ao ano (%)</label><input data-s="taxa" inputmode="decimal" value="${String(taxa).replace('.', ',')}"></div>
        <div class="pills" data-s="sist"><button type="button" class="on" data-v="sac">SAC</button><button type="button" data-v="price">Price</button></div>
      </div>
      <div class="sim-out">
        <span class="muted small" data-o="lbl">Primeira parcela (SAC)</span><b class="sim-big" data-o="p1"></b>
        <ul class="costs"><li><span>Última parcela</span><b data-o="pn"></b></li><li><span>Valor financiado</span><b data-o="fin"></b></li><li><span>Total de juros</span><b data-o="juros"></b></li><li><span>Renda mínima sugerida</span><b data-o="renda"></b></li></ul>
        <a class="btn btn-gold btn-block" data-o="wa" target="_blank" rel="noopener">${ic('wa')} Falar com um especialista</a>
        <p class="muted tiny">Simulação aproximada, sem seguros (MIP/DFI), taxas administrativas e ITBI. As condições reais dependem do banco e da análise de crédito.</p>
      </div></div>`;
  }
  function mountSimulador() {
    $$('[data-sim]').forEach((s) => {
      let sist = 'sac';
      const g = (k) => $(`[data-s="${k}"]`, s), o = (k) => $(`[data-o="${k}"]`, s);
      const calc = () => {
        const V = +digits(g('valor').value) || 0, ent = +g('ent').value, anos = +g('prazo').value;
        const i = Math.pow(1 + (parseFloat(String(g('taxa').value).replace(',', '.')) || 0) / 100, 1 / 12) - 1;
        const P = V * (1 - ent / 100), n = anos * 12;
        let p1, pn, total;
        if (sist === 'sac') { const a = P / n; p1 = a + P * i; pn = a + a * i; total = n * a + i * a * n * (n + 1) / 2; }
        else { p1 = pn = i ? P * i / (1 - Math.pow(1 + i, -n)) : P / n; total = p1 * n; }
        o('ent').textContent = `${ent}% · ${money(V * ent / 100)}`; o('prazo').textContent = `${anos} anos`;
        o('lbl').textContent = sist === 'sac' ? 'Primeira parcela (SAC)' : 'Parcela fixa (Price)';
        o('p1').textContent = money(p1); o('pn').textContent = money(pn); o('fin').textContent = money(P); o('juros').textContent = money(total - P); o('renda').textContent = money(p1 / 0.3);
        o('wa').href = waLink(C().whatsapp, `Olá! Fiz uma simulação no site: imóvel de ${money(V)}, entrada de ${ent}%, ${anos} anos (${sist.toUpperCase()}), primeira parcela de ${money(p1)}. Gostaria de ajuda com o financiamento.`);
      };
      g('valor').addEventListener('input', (e) => { const v = digits(e.target.value); e.target.value = v ? num(v) : ''; calc(); });
      ['ent', 'prazo', 'taxa'].forEach((k) => g(k).addEventListener('input', calc));
      $$('button', g('sist')).forEach((b) => b.addEventListener('click', () => { sist = b.dataset.v; $$('button', g('sist')).forEach((x) => x.classList.toggle('on', x === b)); calc(); }));
      calc();
    });
  }

  function pageFinanciamento() {
    return `<section class="page-head"><div class="container"><nav class="crumbs"><a href="#/">Início</a><span>/</span><span>Financiamento</span></nav><h1>Simule seu financiamento</h1><p class="lead-muted">Calcule as parcelas nos sistemas SAC e Price e fale com quem entende para conseguir as melhores taxas do mercado — a assessoria é gratuita.</p></div></section>
    <section class="section pt-sm"><div class="container fin-layout">
      <div class="panel">${simuladorHtml(450000)}</div>
      <aside class="fin-side">
        <div class="panel"><h3>Como funciona</h3><ol class="steps-list"><li><b>Simule</b> o valor e o prazo que cabem no seu bolso.</li><li><b>Envie</b> a simulação para um especialista da Veleiros.</li><li><b>Comparamos</b> as condições dos bancos para você.</li><li><b>Acompanhamos</b> a aprovação até a assinatura.</li></ol></div>
        <div class="panel"><h3>SAC ou Price?</h3><p class="muted small"><b>SAC:</b> parcelas começam maiores e diminuem com o tempo; paga-se menos juros no total.<br><b>Price:</b> parcelas fixas do começo ao fim, mais previsíveis, com juros totais maiores.</p></div>
        <div class="panel"><h3>Use seu FGTS</h3><p class="muted small">Se você tem pelo menos 3 anos de carteira assinada, pode usar o FGTS na entrada ou para amortizar parcelas. Consulte nossa equipe.</p></div>
      </aside>
    </div></section>`;
  }

  // ---------- anunciar ----------
  function pageAnunciar() {
    return `<section class="page-head navy-head"><div class="container"><nav class="crumbs"><a href="#/">Início</a><span>/</span><span>Anuncie seu imóvel</span></nav><h1>Anuncie seu imóvel com a Veleiros</h1><p class="lead-muted">Avaliação, fotos profissionais, anúncio nos principais portais e acompanhamento jurídico até a assinatura.</p></div></section>
    <section class="section pt-sm"><div class="container fin-layout">
      <div class="panel"><h2 class="h3">Dados do imóvel</h2>
        <form class="form" id="anuncio-form">
          <div class="field"><label>Você quer</label><div class="pills" data-pill="fin"><button type="button" class="on" data-v="Vender">Vender</button><button type="button" data-v="Alugar">Alugar</button><button type="button" data-v="Vender ou alugar">Os dois</button></div></div>
          <div class="row2"><div class="field"><label>Tipo do imóvel</label><select name="tipo">${opt(TIPOS, '')}</select></div><div class="field"><label>Bairro / cidade</label><input name="bairro" required placeholder="Ex.: Costeira, Paranaguá"></div></div>
          <div class="field"><label>Endereço (opcional)</label><input name="end"></div>
          <div class="row3"><div class="field"><label>Quartos</label><input name="q" inputmode="numeric"></div><div class="field"><label>Área (m²)</label><input name="area" inputmode="numeric"></div><div class="field"><label>Valor pretendido</label><input name="valor" inputmode="numeric" placeholder="R$"></div></div>
          <div class="field"><label>Conte um pouco sobre o imóvel</label><textarea name="desc" rows="3"></textarea></div>
          <h2 class="h3" style="margin-top:.6rem">Seus dados</h2>
          <div class="row2"><div class="field"><label>Nome</label><input name="nome" required autocomplete="name"></div><div class="field"><label>Telefone / WhatsApp</label><input name="tel" required inputmode="tel" autocomplete="tel"></div></div>
          <div class="field"><label>E-mail (opcional)</label><input name="email" type="email" autocomplete="email"></div>
          <div class="btn-row"><button class="btn btn-wa" type="submit" name="via" value="wa">${ic('wa')} Enviar pelo WhatsApp</button><button class="btn btn-ghost" type="submit" name="via" value="mail">${ic('mail')} Enviar por e-mail</button></div>
        </form>
      </div>
      <aside class="fin-side">${[['broadcast', 'Divulgação ampla', 'Seu imóvel no nosso site e nos principais portais imobiliários.'], ['scale', 'Segurança jurídica', 'Análise de documentos e contratos sem custo extra.'], ['sign', 'Contrato digital', 'Locação assinada online, com vistoria e garantia.'], ['users', 'Corretores locais', 'Uma equipe que conhece cada bairro de Paranaguá.']].map(([i, t, d]) => `<div class="panel mini">${ic(i)}<div><b>${t}</b><p class="muted small">${d}</p></div></div>`).join('')}</aside>
    </div></section>`;
  }
  function mountAnunciar() {
    const f = $('#anuncio-form');
    $$('[data-pill] button', f).forEach((b) => b.addEventListener('click', () => $$('button', b.parentNode).forEach((x) => x.classList.toggle('on', x === b))));
    f.addEventListener('submit', (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(f)); const quer = $('[data-pill] .on', f).dataset.v;
      const txt = `Olá, Veleiros! Quero ${quer.toLowerCase()} meu imóvel.\n\nTipo: ${TIPOS[d.tipo]}\nLocal: ${d.bairro}${d.end ? '\nEndereço: ' + d.end : ''}${d.q ? '\nQuartos: ' + d.q : ''}${d.area ? '\nÁrea: ' + d.area + ' m²' : ''}${d.valor ? '\nValor pretendido: R$ ' + d.valor : ''}${d.desc ? '\nSobre: ' + d.desc : ''}\n\nNome: ${d.nome}\nTelefone: ${d.tel}${d.email ? '\nE-mail: ' + d.email : ''}`;
      DB.contato('anuncio', { nome: d.nome, tel: d.tel, email: d.email, msg: txt, dados: { quer, tipo: d.tipo, bairro: d.bairro, valor: d.valor } });
      if (e.submitter?.value === 'mail') location.href = `mailto:${C().email}?subject=${encodeURIComponent('Quero anunciar meu imóvel')}&body=${encodeURIComponent(txt)}`;
      else window.open(waLink(C().whatsapp, txt), '_blank', 'noopener');
      toast('Obrigado! Nossa equipe vai retornar em breve.');
    });
  }

  // ---------- contato ----------
  function pageContato(p) {
    const c = C(); const enc = p.get('assunto') === 'encomenda';
    return `<section class="page-head"><div class="container"><nav class="crumbs"><a href="#/">Início</a><span>/</span><span>Contato</span></nav><h1>Fale com a Veleiros</h1><p class="lead-muted">Estamos na Costeira, em Paranaguá. Atendemos por telefone, WhatsApp, e-mail e pessoalmente.</p></div></section>
    <section class="section pt-sm"><div class="container contact">
      <div class="panel"><h2 class="h3">Envie uma mensagem</h2>
        <form class="form" id="contato-form">
          <div class="field"><label>Assunto</label><select name="assunto"><option>Quero comprar um imóvel</option><option>Quero alugar um imóvel</option><option ${enc ? 'selected' : ''}>Encomendar um imóvel</option><option>Quero anunciar meu imóvel</option><option>Sou inquilino / proprietário</option><option>Outro assunto</option></select></div>
          <div class="row2"><div class="field"><label>Nome</label><input name="nome" required autocomplete="name"></div><div class="field"><label>Telefone / WhatsApp</label><input name="tel" required inputmode="tel" autocomplete="tel"></div></div>
          <div class="field"><label>Mensagem</label><textarea name="msg" rows="4" required ${enc ? 'placeholder="Tipo, bairro, quartos, faixa de preço…"' : ''}></textarea></div>
          <div class="btn-row"><button class="btn btn-wa" type="submit" value="wa">${ic('wa')} Enviar pelo WhatsApp</button><button class="btn btn-ghost" type="submit" value="mail">${ic('mail')} Enviar por e-mail</button></div>
        </form>
      </div>
      <div class="contact-info">
        <div class="panel"><h3>${ic('pin')} Endereço</h3><p>${esc(c.endereco)}</p><iframe class="map sm" loading="lazy" title="Mapa da Veleiros" src="https://www.openstreetmap.org/export/embed.html?bbox=${c.mapa.lng - 0.006}%2C${c.mapa.lat - 0.004}%2C${c.mapa.lng + 0.006}%2C${c.mapa.lat + 0.004}&layer=mapnik&marker=${c.mapa.lat}%2C${c.mapa.lng}"></iframe><a class="link-arrow" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.endereco)}">Como chegar ${ic('arrow')}</a></div>
        <div class="panel"><h3>${ic('phone')} Telefones</h3>${c.telefones.map((t) => `<a class="line" href="tel:${digits(t)}">${esc(t)}</a>`).join('')}<a class="line" href="mailto:${esc(c.email)}">${esc(c.email)}</a></div>
        <div class="panel"><h3>${ic('clock')} Horário</h3><ul class="costs">${c.horarios.map(([d, h]) => `<li><span>${esc(d)}</span><b>${esc(h)}</b></li>`).join('')}</ul></div>
      </div>
    </div></section>`;
  }
  function mountContato() {
    $('#contato-form').addEventListener('submit', (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
      const txt = `Olá, Veleiros!\n\nAssunto: ${d.assunto}\nNome: ${d.nome}\nTelefone: ${d.tel}\n\n${d.msg}`;
      DB.contato(/encomendar/i.test(d.assunto) ? 'encomenda' : /anunciar/i.test(d.assunto) ? 'anuncio' : 'contato', { nome: d.nome, tel: d.tel, msg: `${d.assunto}\n\n${d.msg}` });
      if (e.submitter?.value === 'mail') location.href = `mailto:${C().email}?subject=${encodeURIComponent(d.assunto)}&body=${encodeURIComponent(txt)}`;
      else window.open(waLink(C().whatsapp, txt), '_blank', 'noopener');
      toast('Mensagem pronta para envio.');
    });
  }

  // ---------- equipe / favoritos / comparar / privacidade ----------
  function pageEquipe() {
    return `<section class="page-head"><div class="container"><nav class="crumbs"><a href="#/">Início</a><span>/</span><span>Equipe</span></nav><h1>Nossa equipe</h1><p class="lead-muted">Corretores que conhecem Paranaguá de ponta a ponta.</p></div></section>
    <section class="section pt-sm"><div class="container team">${DB.equipe.map((p, i) => { const n = publicados().filter((x) => x.corretor === p.id).length; return `<div class="panel member reveal" style="--d:${(i % 3) * .07}s">${avatar(p, 'xl')}<h3>${esc(p.nome)}</h3><span class="role">${esc(p.cargo || 'Corretor')}</span>${p.creci ? `<span class="muted small">${esc(p.creci)}</span>` : ''}<p>${esc(p.bio || '')}</p><div class="agent-links">${p.whatsapp ? `<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="${waLink(p.whatsapp, 'Olá, ' + p.nome.split(' ')[0] + '! Vim pelo site da Veleiros.')}">${ic('wa')} WhatsApp</a>` : ''}${p.email ? `<a class="btn btn-ghost btn-sm" href="mailto:${esc(p.email)}">${ic('mail')}</a>` : ''}</div><small class="muted">${n} imóve${n === 1 ? 'l' : 'is'} no site</small></div>`; }).join('')}</div></section>`;
  }
  function pageFavoritos() {
    const list = [...favs].map(byId).filter((i) => i && i.publicado !== false);
    return `<section class="page-head"><div class="container"><nav class="crumbs"><a href="#/">Início</a><span>/</span><span>Favoritos</span></nav><h1>Seus favoritos</h1><p class="lead-muted">Os imóveis que você salvou ficam guardados neste navegador.</p></div></section>
    <section class="section pt-sm"><div class="container">${list.length ? `<div class="btn-row" style="margin-bottom:1.5rem"><a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="${waLink(C().whatsapp, 'Olá! Tenho interesse nestes imóveis:\n' + list.map((i) => `• ${i.id} — ${i.titulo}`).join('\n'))}">${ic('wa')} Enviar lista para um corretor</a></div><div class="grid">${list.map(card).join('')}</div>` : empty('Nenhum favorito ainda', 'Toque no coração de um imóvel para salvá-lo aqui.', '<a class="btn btn-gold" href="#/imoveis">Ver imóveis</a>')}</div></section>`;
  }
  function pageComparar() {
    const list = cmp.map(byId).filter(Boolean);
    const rows = [['Valor', (i) => priceTxt(i)], ['Finalidade', (i) => FIN[i.finalidade]], ['Tipo', (i) => TIPOS[i.tipo] || '—'], ['Bairro', (i) => esc(loc(i))], ['Área', (i) => (i.area ? num(i.area) + ' m²' : '—')], ['Quartos', (i) => i.quartos || '—'], ['Suítes', (i) => i.suites || '—'], ['Banheiros', (i) => i.banheiros || '—'], ['Vagas', (i) => i.vagas || '—'], ['Condomínio', (i) => (i.condominio ? money(i.condominio) : '—')], ['IPTU', (i) => (i.iptu ? money(i.iptu) : '—')], ['Valor/m²', (i) => (i.area && i.preco ? money(i.preco / i.area) : '—')], ['Financiamento', (i) => (i.aceita_financiamento ? 'Sim' : '—')], ['Características', (i) => esc((i.caracteristicas || []).join(', ') || '—')]];
    return `<section class="page-head"><div class="container"><nav class="crumbs"><a href="#/">Início</a><span>/</span><span>Comparar</span></nav><h1>Comparar imóveis</h1></div></section>
    <section class="section pt-sm"><div class="container">${list.length ? `<div class="table-wrap"><table class="cmp-table"><thead><tr><th></th>${list.map((i) => `<th><a href="#/imovel/${encodeURIComponent(i.id)}"><img src="${esc(cover(i))}" alt=""><b>${esc(i.titulo)}</b></a><button class="btn btn-ghost btn-sm" data-cmp="${esc(i.id)}">Remover</button></th>`).join('')}</tr></thead><tbody>${rows.map(([l, fn]) => `<tr><td>${l}</td>${list.map((i) => `<td>${fn(i)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : empty('Nada para comparar', 'Use o botão de comparar nos cartões (até 3 imóveis).', '<a class="btn btn-gold" href="#/imoveis">Ver imóveis</a>')}</div></section>`;
  }
  function pagePrivacidade() {
    const c = C();
    return `<section class="page-head"><div class="container"><h1>Privacidade e termos de uso</h1><p class="lead-muted">Atualizado em 8 de dezembro de 2026.</p></div></section>
    <section class="section pt-sm"><div class="container legal panel">
      <h2>Quem somos</h2><p>${esc(c.razao)} (${esc(c.creci)}), ${esc(c.endereco)}. Contato: <a href="mailto:${esc(c.email)}">${esc(c.email)}</a>.</p>
      <h2>Quais dados tratamos</h2><p>Este site não exige cadastro de visitantes. Favoritos e imóveis em comparação ficam guardados apenas no seu navegador. Quando você envia um formulário (interesse, visita, anúncio, encomenda ou contato), a mensagem é aberta no seu WhatsApp ou e-mail e só é enviada se você confirmar; a partir daí usamos esses dados apenas para atender o seu pedido, conforme a LGPD (Lei nº 13.709/2018).</p>
      <h2>Seus direitos</h2><p>Você pode pedir acesso, correção ou exclusão dos seus dados pelo e-mail acima.</p>
      <h2>Informações dos anúncios</h2><p>Valores, disponibilidade e características podem mudar sem aviso e devem ser confirmados com a equipe. Imagens podem ser ilustrativas. Nenhuma negociação é concluída automaticamente pelo site.</p>
      <h2>Serviços de terceiros</h2><p>O site é hospedado no GitHub Pages e usa mapas do OpenStreetMap e fontes do Google Fonts, que podem registrar dados técnicos de acesso (como o endereço IP).</p>
    </div></section>`;
  }
  function notFound(t = 'Página não encontrada', p = 'O endereço pode ter mudado.') {
    return `<section class="section"><div class="container">${empty(t, p, '<a class="btn btn-gold" href="#/imoveis">Ver imóveis</a>')}</div></section>`;
  }

  // =========================================================
  //  ÁREA DO CORRETOR (gravação no repositório)
  // =========================================================
  function pageLogin(modo = 'entrar') {
    const cad = modo === 'cadastrar';
    return `<section class="section"><div class="container"><div class="panel login reveal">
      <div class="login-ic">${ic('key')}</div>
      <h1>Área do corretor</h1>
      <p class="muted">${cad ? 'Crie o seu acesso com e-mail e senha. Um administrador da Veleiros precisa aprovar antes de você poder editar o site.' : 'Entre com o e-mail e a senha cadastrados para gerenciar imóveis, pedidos de clientes e a equipe.'}</p>
      <form class="form" id="login-form" data-modo="${cad ? 'cadastrar' : 'entrar'}">
        ${cad ? '<div class="field"><label>Nome completo</label><input name="nome" required autocomplete="name"></div>' : ''}
        <div class="field"><label>E-mail</label><input name="email" type="email" required autocomplete="email"></div>
        <div class="field"><label>Senha</label><input name="senha" type="password" required minlength="6" autocomplete="${cad ? 'new-password' : 'current-password'}"></div>
        <button class="btn btn-navy btn-block" type="submit">${cad ? 'Criar acesso' : 'Entrar'}</button>
      </form>
      ${cad ? '' : '<p class="small" style="margin-top:1rem"><button type="button" class="link-u" id="esqueci">Esqueci minha senha</button></p>'}
      <p class="small" style="margin-top:1.2rem">${cad ? 'Já tem acesso? <a class="link-u" href="#/corretor">Entrar</a>' : 'Ainda não tem acesso? <a class="link-u" href="#/corretor?cadastro=1">Criar acesso</a>'}</p>
    </div></div></section>`;
  }
  function mountLogin() {
    const f = $('#login-form');
    $('#esqueci')?.addEventListener('click', () => pedirLinkSenha(f.email.value));
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(f)); const b = $('button', f); const txt = b.textContent; b.disabled = true; b.textContent = 'Aguarde…';
      try {
        if (f.dataset.modo === 'cadastrar') {
          const r = await DB.signup(d.nome, d.email, d.senha);
          if (r.precisaConfirmar) { app.innerHTML = `<section class="section"><div class="container">${empty('Confirme o seu e-mail', `Enviamos um link de confirmação para ${esc(d.email)}. Depois de confirmar, volte aqui e entre com a sua senha.`, '<a class="btn btn-navy" href="#/corretor">Ir para o login</a>')}</div></section>`; return; }
        } else await DB.login(d.email, d.senha);
        toast(`Bem-vindo, ${DB.user.name.split(' ')[0]}!`); updateAgentLink(); location.hash = '#/corretor'; route();
      } catch (err) { toast(err.message, 'err'); b.disabled = false; b.textContent = txt; }
    });
  }
  function pedirLinkSenha(email = '') {
    const box = openModal(`<h3>Recuperar senha</h3><p class="muted">Enviaremos um link para o seu e-mail. Ao abrir o link, você poderá criar uma senha nova.</p>
      <form class="form" id="rec-form"><div class="field"><label>E-mail cadastrado</label><input name="email" type="email" required value="${esc(email)}" autocomplete="email"></div>
      <button class="btn btn-navy btn-block" type="submit">Enviar link de recuperação</button></form>`);
    $('#rec-form', box).addEventListener('submit', async (e) => {
      e.preventDefault(); const b = $('button', e.target); b.disabled = true;
      try { await DB.enviarLinkSenha(e.target.email.value); closeModal(); toast('Link enviado. Confira o seu e-mail (e a caixa de spam).'); }
      catch (err) { toast(err.message, 'err'); b.disabled = false; }
    });
  }
  function pageConta(p) {
    if (!DB.user) return pageLogin();
    const acao = p.get('acao');
    return `<section class="page-head"><div class="container"><nav class="crumbs"><a href="#/corretor">Área do corretor</a><span>/</span><span>Minha conta</span></nav><h1>Minha conta</h1><p class="lead-muted">${esc(DB.user.email)} · ${DB.user.admin ? 'Administrador' : DB.user.equipe ? 'Corretor' : 'Aguardando aprovação'}</p></div></section>
    <section class="section pt-sm"><div class="container fin-layout"><div id="conta-main">
      <div class="panel"><h2 class="h3">Seus dados</h2><form class="form" id="nome-form"><div class="field"><label>Nome</label><input name="nome" required value="${esc(DB.user.name)}"></div><button class="btn btn-navy" type="submit">Salvar nome</button></form></div>
      <div class="panel" style="margin-top:1rem" id="rec-area"><div class="skeleton" style="height:140px"></div></div>
    </div>
    <aside class="fin-side"><div class="panel"><h3>${ic('key')} Área de recuperação</h3><p class="muted small">Para alterar a senha ou excluir a conta, pedimos uma confirmação pelo link enviado ao seu e-mail. O link vale por alguns minutos.</p></div>
      <a class="btn btn-ghost btn-block" href="#/corretor">Voltar ao painel</a></aside>
    </div></section>`;
  }
  async function mountConta(p) {
    if (!DB.user) return mountLogin();
    $('#nome-form').addEventListener('submit', async (e) => { e.preventDefault(); try { await DB.atualizarNome(e.target.nome.value); toast('Nome atualizado.'); } catch (err) { toast(err.message, 'err'); } });
    const area = $('#rec-area'); const acao = p.get('acao'); const ok = await DB.verificadoRecente();
    if (acao === 'senha' && (ok || DB.recuperando)) {
      area.innerHTML = `<h2 class="h3">Criar nova senha</h2><p class="muted small">E-mail confirmado. Escolha a nova senha.</p>
        <form class="form" id="senha-form"><div class="field"><label>Nova senha</label><input name="s1" type="password" minlength="6" required autocomplete="new-password"></div><div class="field"><label>Repita a nova senha</label><input name="s2" type="password" minlength="6" required autocomplete="new-password"></div><button class="btn btn-navy" type="submit">Salvar nova senha</button></form>`;
      $('#senha-form').addEventListener('submit', async (e) => {
        e.preventDefault(); const { s1, s2 } = Object.fromEntries(new FormData(e.target));
        if (s1 !== s2) return toast('As senhas não são iguais.', 'err');
        try { await DB.novaSenha(s1); DB.recuperando = false; toast('Senha alterada!'); location.hash = '#/corretor'; } catch (err) { toast(err.message, 'err'); }
      });
      return;
    }
    if (acao === 'excluir' && ok) {
      area.innerHTML = `<h2 class="h3">Excluir minha conta</h2><p class="muted">E-mail confirmado. Ao excluir, o seu acesso à Área do corretor é apagado para sempre. Os imóveis e pedidos de clientes continuam no site.</p>
        <form class="form" id="del-form"><div class="field"><label>Digite EXCLUIR para confirmar</label><input name="c" required autocomplete="off"></div><button class="btn btn-danger" type="submit">${ic('trash')} Excluir minha conta</button></form>`;
      $('#del-form').addEventListener('submit', async (e) => {
        e.preventDefault(); if (e.target.c.value.trim().toUpperCase() !== 'EXCLUIR') return toast('Digite EXCLUIR para confirmar.', 'err');
        try { await DB.excluirConta(); updateAgentLink(); toast('Conta excluída.'); location.hash = '#/'; } catch (err) { toast(err.message, 'err'); }
      });
      return;
    }
    area.innerHTML = `<h2 class="h3">Segurança</h2>
      <div class="sec-row"><div><b>Alterar senha</b><p class="muted small">Enviamos um link de confirmação para ${esc(DB.user.email)}.</p></div><button class="btn btn-ghost" id="btn-senha">Enviar link</button></div>
      <div class="sec-row"><div><b>Excluir minha conta</b><p class="muted small">Também exige confirmação pelo link no e-mail.</p></div><button class="btn btn-ghost" id="btn-excluir">${ic('trash')} Enviar link</button></div>
      ${acao ? '<p class="note warn" style="margin-top:1rem">O link expirou ou foi aberto em outro navegador. Peça um novo.</p>' : ''}`;
    const envia = async (b, fn) => { b.disabled = true; try { await fn(); toast('Link enviado. Confira o seu e-mail (e a caixa de spam).'); b.textContent = 'Link enviado'; } catch (err) { toast(err.message, 'err'); b.disabled = false; } };
    $('#btn-senha').onclick = (e) => envia(e.currentTarget, () => DB.enviarLinkSenha(DB.user.email));
    $('#btn-excluir').onclick = (e) => envia(e.currentTarget, () => DB.enviarLinkExcluir());
  }
  function pagePendente() {
    const u = DB.user;
    return `<section class="section"><div class="container"><div class="panel login">
      <div class="login-ic">${ic('clock')}</div><h1>${u.papel === 'bloqueado' ? 'Acesso bloqueado' : 'Aguardando aprovação'}</h1>
      <p class="muted">${u.papel === 'bloqueado' ? 'O seu acesso foi desativado por um administrador.' : `Seu cadastro (${esc(u.email)}) foi recebido. Assim que um administrador da Veleiros aprovar, esta página passa a mostrar o painel.`}</p>
      <div class="btn-row" style="justify-content:center"><button class="btn btn-ghost" onclick="location.reload()">Verificar de novo</button><a class="btn btn-ghost" href="#/conta">Minha conta</a><button class="btn btn-navy" data-logout>${ic('logout')} Sair</button></div>
    </div></div></section>`;
  }
  const SITU = { novo: 'Novo', em_atendimento: 'Em atendimento', concluido: 'Concluído', arquivado: 'Arquivado' };
  const TIPO_CT = { interesse: 'Interesse em imóvel', visita: 'Pedido de visita', anuncio: 'Quer anunciar', encomenda: 'Encomenda de imóvel', contato: 'Contato', financiamento: 'Financiamento' };
  function pagePainel(p) {
    const tab = p.get('aba') || 'imoveis';
    const adm = DB.user.admin;
    const q = norm(p.get('q') || '');
    const ims = ordenar(DB.imoveis, '').filter((i) => !q || norm(`${i.id} ${i.titulo} ${i.bairro}`).includes(q));
    const tabs = [['imoveis', 'Imóveis', 'home'], ['contatos', 'Pedidos de clientes', 'mail'], ['equipe', 'Equipe', 'users'], ...(adm ? [['acessos', 'Acessos', 'key'], ['config', 'Configurações', 'gear']] : [])];
    return `<section class="page-head dash-head"><div class="container dash-top">
      <div class="dash-user">${avatar({ nome: DB.user.name }, 'lg')}<div><span class="eyebrow">Área do corretor · ${adm ? 'Administrador' : 'Corretor'}</span><h1>Olá, ${esc(DB.user.name.split(' ')[0])}</h1><span class="muted small">${esc(DB.user.email)}</span></div></div>
      <div class="btn-row"><a class="btn btn-navy" href="#/corretor/novo">${ic('plus')} Novo imóvel</a><a class="btn btn-ghost" href="#/conta">${ic('key')} Minha conta</a><button class="btn btn-ghost" data-logout>${ic('logout')} Sair</button></div>
    </div>
    <div class="container"><nav class="tabs">${tabs.map(([k, l, i]) => `<a class="${tab === k ? 'on' : ''}" href="#/corretor?aba=${k}">${ic(i)} ${l}</a>`).join('')}</nav></div></section>
    <section class="section pt-sm"><div class="container" id="painel-body">
      ${tab === 'imoveis' ? `
        <div class="kpis">${[['Publicados', DB.imoveis.filter((i) => i.publicado !== false).length], ['À venda', DB.imoveis.filter((i) => i.finalidade === 'venda').length], ['Para alugar', DB.imoveis.filter((i) => i.finalidade === 'aluguel').length], ['Ocultos', DB.imoveis.filter((i) => i.publicado === false).length]].map(([l, n]) => `<div class="panel kpi"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
        <form class="dash-search" id="dash-q"><div class="input-ic">${ic('search')}<input name="q" value="${esc(p.get('q') || '')}" placeholder="Buscar por código, título ou bairro"></div></form>
        <div class="list">${ims.map((i) => `<div class="list-item ${i.publicado === false ? 'off' : ''}">
          <img src="${esc(cover(i))}" alt="" onerror="this.src='${PLACEHOLDER}'">
          <div class="li-body"><b>${esc(i.titulo)}</b><span class="muted small">${esc(i.id)} · ${FIN[i.finalidade]} · ${esc(loc(i))} · ${priceTxt(i)}</span>
            <span class="li-tags">${i.publicado === false ? '<span class="tag tag-dark">Oculto</span>' : '<span class="tag tag-ok">No ar</span>'}${i.destaque ? '<span class="tag tag-gold">Destaque</span>' : ''}${i.lancamento ? '<span class="tag tag-light">Lançamento</span>' : ''}${i.status !== 'disponivel' ? `<span class="tag tag-light">${STATUS[i.status] || ''}</span>` : ''}</span></div>
          <div class="li-actions">
            <button class="icon-btn sm" title="${i.publicado === false ? 'Publicar' : 'Ocultar'}" data-toggle-pub="${esc(i.id)}">${ic(i.publicado === false ? 'eye' : 'eyeoff')}</button>
            <button class="icon-btn sm ${i.destaque ? 'gold' : ''}" title="Destaque" data-toggle-dest="${esc(i.id)}">${ic('star')}</button>
            <a class="icon-btn sm" title="Ver" href="#/imovel/${encodeURIComponent(i.id)}">${ic('arrow')}</a>
            <a class="icon-btn sm" title="Editar" href="#/corretor/editar/${encodeURIComponent(i.id)}">${ic('edit')}</a>
            <button class="icon-btn sm danger" title="Excluir" data-del="${esc(i.id)}">${ic('trash')}</button>
          </div></div>`).join('') || empty('Nenhum imóvel', 'Cadastre o primeiro imóvel da Veleiros.', '<a class="btn btn-navy" href="#/corretor/novo">Novo imóvel</a>')}</div>` : ''}
      ${tab === 'contatos' ? '<div id="ct-box"><div class="skeleton" style="height:240px"></div></div>' : ''}
      ${tab === 'acessos' && adm ? '<div id="ac-box"><div class="skeleton" style="height:200px"></div></div>' : ''}
      ${tab === 'equipe' ? `<div class="sec-head"><div><h2 class="h3">Corretores</h2><p class="muted small">Aparecem na página da equipe e como responsáveis pelos imóveis.</p></div>${adm ? `<button class="btn btn-navy" data-membro="">${ic('plus')} Adicionar</button>` : ''}</div>
        <div class="list">${DB.equipe.map((m) => `<div class="list-item">${avatar(m, 'lg')}<div class="li-body"><b>${esc(m.nome)}</b><span class="muted small">${esc(m.cargo || '')}${m.creci ? ' · ' + esc(m.creci) : ''} · ${DB.imoveis.filter((i) => i.corretor === m.id).length} imóveis</span></div><div class="li-actions">${adm ? `<button class="icon-btn sm" data-membro="${esc(m.id)}">${ic('edit')}</button>${m.id !== 'central' ? `<button class="icon-btn sm danger" data-del-membro="${esc(m.id)}">${ic('trash')}</button>` : ''}` : ''}</div></div>`).join('')}</div>` : ''}
      ${tab === 'config' && adm ? configForm() : ''}
    </div></section>`;
  }
  async function mountContatos() {
    const box = $('#ct-box'); if (!box) return;
    try {
      const L = await DB.listContatos();
      const f = new URLSearchParams(location.hash.split('?')[1] || '').get('sit') || 'abertos';
      const vis = L.filter((c) => (f === 'abertos' ? ['novo', 'em_atendimento'].includes(c.situacao) : f === 'todos' ? true : c.situacao === f));
      box.innerHTML = `<div class="kpis">${[['Novos', L.filter((c) => c.situacao === 'novo').length], ['Em atendimento', L.filter((c) => c.situacao === 'em_atendimento').length], ['Concluídos', L.filter((c) => c.situacao === 'concluido').length], ['Total', L.length]].map(([l, n]) => `<div class="panel kpi"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
        <div class="seg seg-page" style="margin:0 0 1rem">${[['abertos', 'Abertos'], ['concluido', 'Concluídos'], ['arquivado', 'Arquivados'], ['todos', 'Todos']].map(([k, l]) => `<a class="${f === k ? 'on' : ''}" href="#/corretor?aba=contatos&sit=${k}">${l}</a>`).join('')}</div>
        <div class="list">${vis.map((c) => { const im = c.imovel_id ? byId(c.imovel_id) : null; const quando = new Date(c.criado).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
          return `<div class="list-item ct"><span class="avatar lg">${ic(c.tipo === 'visita' ? 'cal' : c.tipo === 'anuncio' ? 'home' : 'mail')}</span>
          <div class="li-body"><b>${esc(c.nome)} <span class="muted small">· ${esc(TIPO_CT[c.tipo] || c.tipo)} · ${quando}</span></b>
            <span class="small">${esc(c.telefone)}${c.email ? ' · ' + esc(c.email) : ''}${im ? ` · <a class="link-u" href="#/imovel/${encodeURIComponent(im.id)}">${esc(im.id)} — ${esc(im.titulo)}</a>` : ''}</span>
            ${c.mensagem ? `<span class="muted small" style="white-space:pre-wrap">${esc(c.mensagem)}</span>` : ''}
            <span class="li-tags"><span class="tag ${c.situacao === 'novo' ? 'tag-gold' : 'tag-light'}">${SITU[c.situacao]}</span>${c.responsavel ? `<span class="tag tag-light">${esc((DB.equipe.find((m) => m.id === c.responsavel) || {}).nome || '')}</span>` : ''}</span></div>
          <div class="li-actions"><a class="icon-btn sm" title="Responder no WhatsApp" target="_blank" rel="noopener" href="${waLink(digits(c.telefone).length >= 10 ? (digits(c.telefone).startsWith('55') ? digits(c.telefone) : '55' + digits(c.telefone)) : C().whatsapp, `Olá, ${c.nome.split(' ')[0]}! Aqui é da Veleiros Imóveis.`)}">${ic('wa')}</a>
            <select class="ct-sit" data-ct="${c.id}" aria-label="Situação">${Object.entries(SITU).map(([k, l]) => `<option value="${k}" ${k === c.situacao ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>`; }).join('') || empty('Nenhum pedido aqui', 'Pedidos de visita, interesse, anúncio e contato feitos no site aparecem nesta lista.')}</div>`;
      $$('.ct-sit', box).forEach((s) => s.addEventListener('change', async () => {
        const meu = DB.equipe.find((m) => m.user_id === DB.user.id);
        try { await DB.updateContato(+s.dataset.ct, { situacao: s.value, ...(s.value === 'em_atendimento' && meu ? { responsavel: meu.id } : {}) }); toast('Pedido atualizado.'); mountContatos(); }
        catch (e) { toast(e.message, 'err'); }
      }));
    } catch (e) { box.innerHTML = empty('Não foi possível carregar os pedidos', e.message); }
  }
  async function mountAcessos() {
    const box = $('#ac-box'); if (!box) return;
    try {
      const L = await DB.listPerfis();
      const PAP = { pendente: 'Aguardando aprovação', corretor: 'Corretor', admin: 'Administrador', bloqueado: 'Bloqueado' };
      box.innerHTML = `<p class="muted small" style="margin-bottom:1rem">Quem cria acesso em "Área do corretor → Criar acesso" aparece aqui como <b>Aguardando aprovação</b>. Mude para <b>Corretor</b> para liberar o painel, ou <b>Administrador</b> para também gerenciar acessos, equipe e configurações.</p>
        <div class="list">${L.map((u) => `<div class="list-item">${avatar({ nome: u.nome || u.email }, 'lg')}<div class="li-body"><b>${esc(u.nome || '—')}</b><span class="muted small">${esc(u.email)} · desde ${new Date(u.criado).toLocaleDateString('pt-BR')}</span></div>
          <div class="li-actions">${u.user_id === DB.user.id ? '<span class="tag tag-light">Você</span>' : `<select class="ac-pap" data-u="${u.user_id}">${Object.entries(PAP).map(([k, l]) => `<option value="${k}" ${k === u.papel ? 'selected' : ''}>${l}</option>`).join('')}</select>`}</div></div>`).join('')}</div>`;
      $$('.ac-pap', box).forEach((s) => s.addEventListener('change', async () => { try { await DB.setPapel(s.dataset.u, s.value); toast('Permissão atualizada.'); } catch (e) { toast(e.message, 'err'); mountAcessos(); } }));
    } catch (e) { box.innerHTML = empty('Não foi possível carregar os acessos', e.message); }
  }
  function configForm() {
    const c = C();
    return `<div class="panel"><form class="form" id="cfg-form"><h2 class="h3">Dados da imobiliária</h2>
      <div class="row2"><div class="field"><label>WhatsApp principal (com DDI e DDD, só números)</label><input name="whatsapp" value="${esc(c.whatsapp)}"></div><div class="field"><label>E-mail</label><input name="email" value="${esc(c.email)}"></div></div>
      <div class="field"><label>Telefones (um por linha)</label><textarea name="telefones" rows="4">${esc(c.telefones.join('\n'))}</textarea></div>
      <div class="field"><label>Endereço</label><input name="endereco" value="${esc(c.endereco)}"></div>
      <div class="row3"><div class="field"><label>CRECI</label><input name="creci" value="${esc(c.creci)}"></div><div class="field"><label>Latitude do escritório</label><input name="lat" value="${esc(c.mapa.lat)}"></div><div class="field"><label>Longitude</label><input name="lng" value="${esc(c.mapa.lng)}"></div></div>
      <div class="field"><label>Horários (um por linha: "Dia | Horário")</label><textarea name="horarios" rows="3">${esc(c.horarios.map((h) => h.join(' | ')).join('\n'))}</textarea></div>
      <div class="row2"><div class="field"><label>Cor principal da marca</label><input type="color" name="cor1" value="${esc((c.cores || {}).primaria || '#0B2A55')}"></div><div class="field"><label>Cor de destaque</label><input type="color" name="cor2" value="${esc((c.cores || {}).destaque || '#2E8BC0')}"></div></div>
      <div class="field"><label>Imagem de fundo atrás de “Seu novo lar começa aqui” (link da imagem)</label><input name="fundo_home" value="${esc(c.fundo_home || '')}" placeholder="https://…"></div>
      <div class="field"><label>Juros ao ano usados no simulador (%)</label><input name="taxa" value="${esc(String(c.taxa_juros_anual).replace('.', ','))}"></div>
      <button class="btn btn-navy" type="submit">Salvar configurações</button></form></div>`;
  }
  async function salvar(fn, msg, okMsg = 'Salvo! A alteração já está no site.') {
    const ov = document.createElement('div'); ov.className = 'saving'; ov.innerHTML = `<div class="spinner"></div><span>${esc(msg)}</span>`; document.body.append(ov);
    try { await fn((t) => { $('span', ov).textContent = t; }); toast(okMsg); return true; }
    catch (e) { console.error(e); toast(e.message || 'Não foi possível salvar.', 'err'); return false; }
    finally { ov.remove(); }
  }
  function mountPainel(p) {
    mountContatos(); mountAcessos();
    $('#dash-q')?.addEventListener('submit', (e) => { e.preventDefault(); location.hash = '#/corretor?aba=imoveis&q=' + encodeURIComponent(e.target.q.value); });
    const upd = (id, patch, msg) => salvar(async () => { const list = DB.imoveis.map((i) => (i.id === id ? { ...i, ...patch, atualizado: new Date().toISOString() } : i)); await DB.saveImoveis(list, msg); }, 'Salvando…').then(route);
    $$('[data-toggle-pub]').forEach((b) => b.addEventListener('click', () => { const im = byId(b.dataset.togglePub); upd(im.id, { publicado: im.publicado === false }, `${im.publicado === false ? 'Publica' : 'Oculta'} ${im.id}`); }));
    $$('[data-toggle-dest]').forEach((b) => b.addEventListener('click', () => { const im = byId(b.dataset.toggleDest); upd(im.id, { destaque: !im.destaque }, `Destaque ${im.id}`); }));
    $$('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const im = byId(b.dataset.del);
      const box = openModal(`<h3>Excluir imóvel?</h3><p class="muted"><b>${esc(im.id)}</b> — ${esc(im.titulo)} será removido do site, junto com as fotos enviadas. Isso não pode ser desfeito pelo site.</p><p class="muted small">Se ele só foi vendido ou alugado, prefira mudar o status ou ocultar.</p><div class="btn-row end"><button class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-danger" id="del-ok">${ic('trash')} Excluir</button></div>`);
      $('#del-ok', box).onclick = async () => { closeModal(); await salvar(async (st) => { await DB.saveImoveis(DB.imoveis.filter((i) => i.id !== im.id), `Exclui ${im.id}`); for (const f of im.fotos || []) if (DB.isOwnPhoto(f)) { st('Removendo fotos…'); try { await DB.deleteFile(f, `Remove foto de ${im.id}`); } catch {} } }, 'Excluindo…', 'Imóvel excluído.'); route(); };
    }));
    $('[data-rm-exemplos]')?.addEventListener('click', () => {
      const box = openModal(`<h3>Remover imóveis de exemplo?</h3><p class="muted">Os ${DB.imoveis.filter((i) => i.exemplo).length} imóveis de demonstração saem do site. Os imóveis cadastrados pela equipe continuam.</p><div class="btn-row end"><button class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-danger" id="rm-ok">Remover</button></div>`);
      $('#rm-ok', box).onclick = async () => { closeModal(); await salvar(() => DB.saveImoveis(DB.imoveis.filter((i) => !i.exemplo), 'Remove imóveis de exemplo'), 'Removendo…'); route(); };
    });
    $$('[data-membro]').forEach((b) => b.addEventListener('click', () => editarMembro(b.dataset.membro)));
    $$('[data-del-membro]').forEach((b) => b.addEventListener('click', async () => {
      const m = DB.equipe.find((x) => x.id === b.dataset.delMembro);
      if (!confirm(`Remover ${m.nome} da equipe? Os imóveis dele passam para o Atendimento Veleiros.`)) return;
      await salvar(async () => { await DB.saveEquipe(DB.equipe.filter((x) => x.id !== m.id), `Remove ${m.nome} da equipe`); if (DB.imoveis.some((i) => i.corretor === m.id)) await DB.saveImoveis(DB.imoveis.map((i) => (i.corretor === m.id ? { ...i, corretor: 'central' } : i)), `Imóveis de ${m.nome} → central`); }, 'Salvando…'); route();
    }));
    $('#cfg-form')?.addEventListener('submit', async (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
      const cfg = { ...C(), whatsapp: digits(d.whatsapp), email: d.email.trim(), telefones: d.telefones.split('\n').map((s) => s.trim()).filter(Boolean), endereco: d.endereco.trim(), creci: d.creci.trim(), mapa: { lat: parseFloat(d.lat) || C().mapa.lat, lng: parseFloat(d.lng) || C().mapa.lng }, horarios: d.horarios.split('\n').map((l) => l.split('|').map((s) => s.trim())).filter((x) => x[0]), taxa_juros_anual: parseFloat(String(d.taxa).replace(',', '.')) || 10.5, hero: C().hero || '', fundo_home: (d.fundo_home || '').trim(), cores: { primaria: d.cor1, destaque: d.cor2 } };
      if (await salvar(() => DB.saveConfig(cfg, 'Atualiza configurações'), 'Salvando…')) { fillChrome(); route(); }
    });
  }
  function editarMembro(id) {
    const m = DB.equipe.find((x) => x.id === id) || { id: '', nome: '', cargo: 'Corretor(a)', creci: '', telefone: '', whatsapp: '', email: '', ordem: 0, foto: '', bio: '' };
    const box = openModal(`<h3>${id ? 'Editar' : 'Adicionar'} corretor</h3><form class="form" id="m-form">
      <div class="field"><label>Nome</label><input name="nome" required value="${esc(m.nome)}"></div>
      <div class="row2"><div class="field"><label>Cargo</label><input name="cargo" value="${esc(m.cargo)}"></div><div class="field"><label>CRECI</label><input name="creci" value="${esc(m.creci)}"></div></div>
      <div class="row2"><div class="field"><label>Telefone</label><input name="telefone" value="${esc(m.telefone)}"></div><div class="field"><label>WhatsApp (55 + DDD + número)</label><input name="whatsapp" value="${esc(m.whatsapp)}"></div></div>
      <div class="row2"><div class="field"><label>E-mail</label><input name="email" type="email" value="${esc(m.email)}"></div><div class="field"><label>Ordem na página da equipe</label><input name="ordem" inputmode="numeric" value="${esc(m.ordem || 0)}"></div></div>
      <div class="field"><label>Foto</label><input name="foto_file" type="file" accept="image/*"></div>
      <div class="field"><label>Apresentação</label><textarea name="bio" rows="3">${esc(m.bio)}</textarea></div>
      <div class="btn-row end"><button type="button" class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-navy" type="submit">Salvar</button></div></form>`);
    $('#m-form', box).addEventListener('submit', async (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); const file = e.target.foto_file.files[0];
      closeModal();
      await salvar(async (st) => {
        const novo = { ...m, nome: d.nome.trim(), cargo: d.cargo.trim(), creci: d.creci.trim(), telefone: d.telefone.trim(), whatsapp: digits(d.whatsapp), email: d.email.trim(), ordem: +digits(d.ordem) || 0, bio: d.bio.trim() };
        if (!novo.id) { let base = slug(novo.nome) || 'corretor', k = base, n = 2; while (DB.equipe.some((x) => x.id === k)) k = base + '-' + n++; novo.id = k; }
        if (file) { st('Enviando foto…'); const blob = await compress(file, 600, 0.85); novo.foto = await DB.uploadFoto(blob, `equipe-${novo.id}-${Date.now()}.jpg`); }
        const list = id ? DB.equipe.map((x) => (x.id === id ? novo : x)) : [...DB.equipe, novo];
        await DB.saveEquipe(list, `${id ? 'Edita' : 'Adiciona'} ${novo.nome} na equipe`);
      }, 'Salvando…');
      route();
    });
  }

  // ---------- formulário de imóvel ----------
  let fotosEdit = []; // [{url} | {file, preview}]
  function pageForm(id) {
    const im = id ? byId(id) : null;
    if (id && !im) return notFound('Imóvel não encontrado');
    const v = im || { id: DB.nextId(), titulo: '', tipo: 'casa', finalidade: 'venda', status: 'disponivel', destaque: false, lancamento: false, preco: '', condominio: '', iptu: '', area: '', quartos: '', suites: '', banheiros: '', vagas: '', endereco: '', bairro: '', cidade: 'Paranaguá', lat: '', lng: '', descricao: '', caracteristicas: [], aceita_financiamento: true, aceita_permuta: false, fotos: [], corretor: (DB.equipe.find((m) => m.user_id === DB.user.id) || DB.equipe[0] || {}).id, publicado: true };
    fotosEdit = (v.fotos || []).map((url) => ({ url }));
    const nf = (n, l, ph = '') => `<div class="field"><label>${l}</label><input name="${n}" inputmode="numeric" value="${esc(v[n] ?? '')}" placeholder="${ph}"></div>`;
    return `<section class="page-head dash-head"><div class="container"><nav class="crumbs"><a href="#/corretor">Área do corretor</a><span>/</span><span>${im ? 'Editar ' + esc(im.id) : 'Novo imóvel'}</span></nav><h1>${im ? 'Editar imóvel' : 'Novo imóvel'}</h1></div></section>
    <section class="section pt-sm"><div class="container"><form class="form im-form" id="im-form">
      <div class="panel"><h2 class="h3">Informações principais</h2>
        <div class="row3"><div class="field"><label>Código</label><input name="id" value="${esc(v.id)}" ${im ? 'readonly' : ''} required></div><div class="field"><label>Finalidade</label><select name="finalidade">${opt(FIN, v.finalidade)}</select></div><div class="field"><label>Tipo</label><select name="tipo">${opt(TIPOS, v.tipo)}</select></div></div>
        <div class="field"><label>Título do anúncio</label><input name="titulo" required maxlength="90" value="${esc(v.titulo)}" placeholder="Ex.: Casa com 3 quartos e piscina na Costeira"></div>
        <div class="field"><label>Descrição</label><textarea name="descricao" rows="6">${esc(v.descricao)}</textarea></div>
        <div class="row3"><div class="field"><label>Situação</label><select name="status">${opt(STATUS, v.status)}</select></div><div class="field"><label>Corretor responsável</label><select name="corretor">${DB.equipe.map((m) => `<option value="${esc(m.id)}" ${m.id === v.corretor ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></div>
          <div class="field"><label>Opções</label><label class="check"><input type="checkbox" name="publicado" ${v.publicado !== false ? 'checked' : ''}> Publicado no site</label><label class="check"><input type="checkbox" name="destaque" ${v.destaque ? 'checked' : ''}> Destaque</label><label class="check"><input type="checkbox" name="lancamento" ${v.lancamento ? 'checked' : ''}> Lançamento</label></div></div>
      </div>
      <div class="panel"><h2 class="h3">Valores e medidas</h2>
        <div class="row3">${nf('preco', 'Valor (R$)', 'Venda ou aluguel mensal')}${nf('condominio', 'Condomínio (R$)')}${nf('iptu', 'IPTU anual (R$)')}</div>
        <div class="row5">${nf('area', 'Área (m²)')}${nf('quartos', 'Quartos')}${nf('suites', 'Suítes')}${nf('banheiros', 'Banheiros')}${nf('vagas', 'Vagas')}</div>
        <div class="field"><label class="check"><input type="checkbox" name="aceita_financiamento" ${v.aceita_financiamento ? 'checked' : ''}> Aceita financiamento</label><label class="check"><input type="checkbox" name="aceita_permuta" ${v.aceita_permuta ? 'checked' : ''}> Aceita permuta</label></div>
        <div class="field"><label>Características</label><div class="chips-check">${[...new Set([...CARACTERISTICAS, ...(v.caracteristicas || [])])].map((c) => `<label><input type="checkbox" name="car" value="${esc(c)}" ${(v.caracteristicas || []).includes(c) ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}</div></div>
      </div>
      <div class="panel"><h2 class="h3">Localização</h2>
        <div class="row3"><div class="field"><label>Endereço (opcional — aparece no site)</label><input name="endereco" value="${esc(v.endereco)}"></div><div class="field"><label>Bairro</label><input name="bairro" required list="dl-bairros" value="${esc(v.bairro)}"></div><div class="field"><label>Cidade</label><input name="cidade" required value="${esc(v.cidade)}"></div></div>
        <datalist id="dl-bairros">${['Centro', 'Centro Histórico', 'Costeira', 'Estradinha', 'Oceania', 'Jardim Guaraituba', 'Jardim Iguaçu', 'Vila Paranaguá', 'Rocio', 'Vila Itiberê', 'Raia', 'Emboguaçu', 'Porto dos Padres', 'Ilha do Mel', ...bairros()].filter((x, i, a) => a.indexOf(x) === i).map((b) => `<option>${esc(b)}</option>`).join('')}</datalist>
        <div class="row3"><div class="field"><label>Latitude (opcional)</label><input name="lat" value="${esc(v.lat)}" placeholder="-25.52"></div><div class="field"><label>Longitude</label><input name="lng" value="${esc(v.lng)}" placeholder="-48.51"></div><div class="field"><label>&nbsp;</label><button type="button" class="btn btn-ghost" id="geo">${ic('pin')} Buscar pelo endereço</button></div></div>
      </div>
      <div class="panel"><h2 class="h3">Fotos</h2><p class="muted small">A primeira foto é a capa. Arraste para reordenar. As fotos são reduzidas automaticamente antes do envio.</p>
        <label class="drop" id="drop">${ic('upload')}<b>Clique ou arraste as fotos aqui</b><span class="muted small">JPG, PNG ou WebP</span><input type="file" id="files" accept="image/*" multiple hidden></label>
        <div class="field"><label>Ou cole o link de uma imagem</label><div class="row-inline"><input id="foto-url" placeholder="https://…"><button type="button" class="btn btn-ghost" id="add-url">Adicionar</button></div></div>
        <div class="thumbs" id="thumbs"></div>
      </div>
      <div class="form-bar"><a class="btn btn-ghost" href="#/corretor">Cancelar</a><button class="btn btn-gold" type="submit">${ic('check')} ${im ? 'Salvar alterações' : 'Cadastrar imóvel'}</button></div>
    </form></div></section>`;
  }
  function renderThumbs() {
    const t = $('#thumbs');
    t.innerHTML = fotosEdit.map((f, i) => `<div class="thumb" draggable="true" data-i="${i}"><img src="${esc(f.preview || fotoUrl(f.url))}" alt="">${i === 0 ? '<span class="tag tag-gold">Capa</span>' : ''}<div class="thumb-tools"><button type="button" data-cover="${i}" title="Tornar capa">${ic('star')}</button><button type="button" data-rm="${i}" title="Remover">${ic('x')}</button></div></div>`).join('');
    let from = null;
    $$('.thumb', t).forEach((el) => {
      el.addEventListener('dragstart', () => { from = +el.dataset.i; el.classList.add('dragging'); });
      el.addEventListener('dragend', () => el.classList.remove('dragging'));
      el.addEventListener('dragover', (e) => e.preventDefault());
      el.addEventListener('drop', (e) => { e.preventDefault(); const to = +el.dataset.i; if (from == null || from === to) return; const [x] = fotosEdit.splice(from, 1); fotosEdit.splice(to, 0, x); renderThumbs(); });
    });
    $$('[data-rm]', t).forEach((b) => (b.onclick = () => { fotosEdit.splice(+b.dataset.rm, 1); renderThumbs(); }));
    $$('[data-cover]', t).forEach((b) => (b.onclick = () => { const [x] = fotosEdit.splice(+b.dataset.cover, 1); fotosEdit.unshift(x); renderThumbs(); }));
  }
  function mountForm(id) {
    const form = $('#im-form'); if (!form) return;
    renderThumbs();
    const addFiles = (files) => { [...files].filter((f) => f.type.startsWith('image/')).forEach((file) => fotosEdit.push({ file, preview: URL.createObjectURL(file) })); renderThumbs(); };
    $('#files').addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
    const drop = $('#drop');
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));
    $('#add-url').onclick = () => { const u = $('#foto-url').value.trim(); if (/^https?:\/\//.test(u)) { fotosEdit.push({ url: u }); $('#foto-url').value = ''; renderThumbs(); } else toast('Cole um link que comece com https://', 'err'); };
    $('#geo').onclick = async () => {
      const q = [form.endereco.value, form.bairro.value, form.cidade.value, 'PR', 'Brasil'].filter(Boolean).join(', ');
      try { const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q)); const j = await r.json(); if (!j[0]) throw 0; form.lat.value = (+j[0].lat).toFixed(5); form.lng.value = (+j[0].lon).toFixed(5); toast('Localização encontrada.'); }
      catch { toast('Não encontramos esse endereço. Preencha a latitude/longitude manualmente.', 'err'); }
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = new FormData(form); const g = (k) => String(d.get(k) || '').trim(); const n = (k) => +digits(g(k)) || 0;
      const codigo = g('id').toUpperCase();
      if (!id && DB.imoveis.some((i) => i.id.toUpperCase() === codigo)) return toast('Já existe um imóvel com esse código.', 'err');
      const antigo = id ? byId(id) : null;
      const ok = await salvar(async (st) => {
        const urls = []; let k = 0; const novos = fotosEdit.filter((f) => f.file).length;
        for (const f of fotosEdit) {
          if (f.file) { k++; st(`Enviando foto ${k} de ${novos}…`); const blob = await compress(f.file, 1800, 0.82); urls.push(await DB.uploadFoto(blob, `${slug(codigo)}-${Date.now()}-${k}.jpg`)); }
          else urls.push(f.url);
        }
        st('Gravando no banco de dados…');
        const im = { ...(antigo || {}), id: codigo, titulo: g('titulo'), tipo: g('tipo'), finalidade: g('finalidade'), status: g('status'), destaque: !!d.get('destaque'), lancamento: !!d.get('lancamento'), publicado: !!d.get('publicado'),
          preco: n('preco'), condominio: n('condominio'), iptu: n('iptu'), area: n('area'), quartos: n('quartos'), suites: n('suites'), banheiros: n('banheiros'), vagas: n('vagas'),
          endereco: g('endereco'), bairro: g('bairro'), cidade: g('cidade'), lat: parseFloat(g('lat').replace(',', '.')) || null, lng: parseFloat(g('lng').replace(',', '.')) || null,
          descricao: g('descricao'), caracteristicas: d.getAll('car'), aceita_financiamento: !!d.get('aceita_financiamento'), aceita_permuta: !!d.get('aceita_permuta'),
          fotos: urls, corretor: g('corretor'), criado: antigo?.criado || new Date().toISOString(), atualizado: new Date().toISOString() };
        delete im.exemplo;
        const list = id ? DB.imoveis.map((i) => (i.id === id ? im : i)) : [im, ...DB.imoveis];
        await DB.saveImoveis(list, `${id ? 'Atualiza' : 'Cadastra'} ${codigo} — ${im.titulo}`);
        // apaga do repositório as fotos enviadas que foram removidas
        for (const f of antigo?.fotos || []) if (DB.isOwnPhoto(f) && !urls.includes(f)) { try { await DB.deleteFile(f, `Remove foto de ${codigo}`); } catch {} }
      }, 'Salvando…', id ? 'Alterações salvas e publicadas.' : 'Imóvel cadastrado e publicado.');
      if (ok) location.hash = '#/corretor';
    });
  }
  // reduz a imagem no navegador antes de enviar
  function compress(file, max, q) {
    return new Promise((res, rej) => {
      const img = new Image(); img.onload = () => {
        let { width: w, height: h } = img; const s = Math.min(1, max / Math.max(w, h)); w = Math.round(w * s); h = Math.round(h * s);
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
        cv.toBlob((b) => (b ? res(b) : rej(new Error('Falha ao processar a imagem.'))), 'image/jpeg', q); URL.revokeObjectURL(img.src);
      };
      img.onerror = () => rej(new Error('Imagem inválida: ' + file.name)); img.src = URL.createObjectURL(file);
    });
  }

  // =========================================================
  //  ROTEADOR
  // =========================================================
  function parse() {
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = h.split('?');
    return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(qs || '') };
  }
  function route() {
    const { parts, params } = parse();
    const [a, b, c] = parts;
    let html, mount = () => {}, nav = '';
    document.title = 'Veleiros Imóveis — A sua imobiliária em Paranaguá';
    if (!a) { html = pageHome(); mount = mountHome; nav = 'inicio'; }
    else if (a === 'imoveis') { html = pageImoveis(params); mount = () => mountImoveis(params); nav = params.get('praia') ? 'praia' : params.get('f') || ''; }
    else if (a === 'imovel' && b) { html = pageImovel(b); mount = () => mountImovel(b); nav = byId(b)?.finalidade || ''; }
    else if (a === 'financiamento') { html = pageFinanciamento(); mount = mountSimulador; nav = a; }
    else if (a === 'anunciar') { html = pageAnunciar(); mount = mountAnunciar; nav = a; }
    else if (a === 'contato') { html = pageContato(params); mount = mountContato; nav = a; }
    else if (a === 'equipe') html = pageEquipe();
    else if (a === 'conta') { html = pageConta(params); mount = () => mountConta(params); }
    else if (a === 'sobre') { html = pageSobre(); nav = 'sobre'; }
    else if (a === 'favoritos') html = pageFavoritos();
    else if (a === 'comparar') html = pageComparar();
    else if (a === 'privacidade') html = pagePrivacidade();
    else if (a === 'corretor') {
      if (!DB.user) { html = pageLogin(params.get('cadastro') ? 'cadastrar' : 'entrar'); mount = mountLogin; }
      else if (!DB.user.equipe) { html = pagePendente(); }
      else if (b === 'novo') { html = pageForm(null); mount = () => mountForm(null); }
      else if (b === 'editar' && c) { html = pageForm(c); mount = () => mountForm(c); }
      else { html = pagePainel(params); mount = () => mountPainel(params); }
    } else html = notFound();
    app.innerHTML = html;
    document.body.classList.toggle('agent-mode', a === 'corretor');
    $$('[data-nav]').forEach((l) => l.classList.toggle('active', l.dataset.nav === nav));
    closeMenu(); mount(); reveal(); renderCmpBar();
    app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter');
    const prev = route.last; route.last = a + '/' + (b || '');
    if (prev !== route.last) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); }
  }

  // ---------- eventos globais ----------
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-logout]')) { DB.logout().then(() => { updateAgentLink(); return DB.load(); }).then(() => { location.hash = '#/'; route(); }); toast('Você saiu da Área do corretor.'); return; }
    const f = e.target.closest('[data-fav]');
    if (f) { e.preventDefault(); const on = toggleFav(f.dataset.fav); $$(`[data-fav="${CSS.escape(f.dataset.fav)}"]`).forEach((x) => { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); const s = $('span', x); if (s) s.textContent = on ? 'Salvo' : 'Salvar'; }); if (location.hash.startsWith('#/favoritos')) route(); return; }
    const c = e.target.closest('[data-cmp]');
    if (c) { e.preventDefault(); const on = toggleCmp(c.dataset.cmp); $$(`[data-cmp="${CSS.escape(c.dataset.cmp)}"]`).forEach((x) => x.classList.toggle('on', on)); if (location.hash.startsWith('#/comparar')) route(); return; }
    if (e.target.closest('[data-cmp-clear]')) { cmp = []; ls.set('vel_cmp', cmp); renderCmpBar(); $$('[data-cmp].on').forEach((x) => x.classList.remove('on')); }
  });
  const menuBtn = $('#menu-btn');
  const setMenuTop = () => {};
  function closeMenu() { $('#nav-links').classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'Abrir menu'); document.body.classList.remove('menu-open'); }
  function openMenu() { $('#header').classList.remove('hide'); setMenuTop(); $('#nav-links').classList.add('open'); menuBtn.setAttribute('aria-expanded', 'true'); menuBtn.setAttribute('aria-label', 'Fechar menu'); document.body.classList.add('menu-open'); }
  menuBtn.addEventListener('click', () => ($('#nav-links').classList.contains('open') ? closeMenu() : openMenu()));
  $('#nav-links').addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { closeMenu(); menuBtn.focus(); } });
  
  $('#menu-theme').addEventListener('click', () => $('#theme-btn').click());
  $('#theme-btn').addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = next; try { localStorage.setItem('vel_theme', next); } catch {}
  });
  let lastY = 0, ticking = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function onScroll() {
    ticking = false;
    const y = scrollY, h = $('#header'), max = document.documentElement.scrollHeight - innerHeight;
    h.classList.toggle('scrolled', y > 40);
    h.classList.toggle('hide', y > 500 && y > lastY + 2 && !document.body.classList.contains('menu-open'));
    if (y < lastY - 2) h.classList.remove('hide');
    lastY = y;
    $('#progress').style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    $('#to-top').classList.toggle('show', y > 900);
    const hb = null; if (hb && !reduce && y < innerHeight * 1.2) hb.style.setProperty('--hy', (y * 0.35).toFixed(1) + 'px');
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  $('#to-top').addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  // leve inclinação 3D dos cartões acompanhando o mouse
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    document.addEventListener('pointermove', (e) => {
      const c = e.target.closest('.card'); if (!c) return;
      const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--ry', (x * 5).toFixed(2) + 'deg'); c.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg');
    });
    document.addEventListener('pointerout', (e) => { const c = e.target.closest('.card'); if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } });
  }
  addEventListener('hashchange', route);

  function updateAgentLink() { const l = $('#agent-link span'); if (l) l.textContent = DB.user ? 'Painel do corretor' : 'Área do corretor'; }
  function applyBrand() {
    const k = C().cores || {}; const ok = (v) => /^#[0-9a-f]{6}$/i.test(v || '');
    const r = document.documentElement.style;
    if (ok(k.primaria)) r.setProperty('--brand', k.primaria);
    if (ok(k.destaque)) r.setProperty('--brand-2', k.destaque);
    const m = document.querySelector('meta[name="theme-color"]'); if (m && ok(k.primaria)) m.content = k.primaria;
  }
  function fillChrome() {
    const c = C(); applyBrand();
    $$('[data-cfg="endereco"]').forEach((el) => (el.textContent = c.endereco));
    $$('[data-cfg="telefone"]').forEach((el) => (el.textContent = c.telefones[0]));
    $$('[data-cfg="creci"]').forEach((el) => (el.textContent = c.creci));
    $$('[data-tel]').forEach((el) => (el.href = 'tel:' + digits(c.telefones[0])));
    $('#wa-float').href = waLink(c.whatsapp, 'Olá, Veleiros! Vim pelo site e gostaria de atendimento.');
    $('#menu-wa').href = $('#wa-float').href;
    $('#menu-tel').href = 'tel:' + digits(c.telefones[0]); $('#menu-tel').textContent = 'Ligar: ' + c.telefones[0];
    $('#f-contato').innerHTML = `${c.telefones.map((t) => `<a href="tel:${digits(t)}">${esc(t)}</a>`).join('')}<a href="mailto:${esc(c.email)}">${esc(c.email)}</a><p>${esc(c.endereco)}</p><p class="f-hours">${c.horarios.map(([d, h]) => `${esc(d)}: ${esc(h)}`).join('<br>')}</p>`;
    $('#year').textContent = new Date().getFullYear();
    // logo original da Veleiros (se não carregar, fica o veleiro desenhado)
    const logo = c.logo || c.logo_original;
    if (logo) $$('.brand').forEach((b) => {
      if ($('.brand-logo', b)) return;
      const img = new Image(); img.className = 'brand-logo'; img.alt = 'Veleiros Imóveis'; img.decoding = 'async';
      img.onload = () => b.classList.add('has-logo'); img.onerror = () => img.remove();
      img.src = logo; b.prepend(img);
    });
  }

  // ---------- início ----------
  (async function start() {
    try { await DB.load(); }
    catch (e) { console.error(e); app.innerHTML = `<section class="section"><div class="container">${empty('Não foi possível carregar os imóveis', 'Verifique sua conexão e recarregue a página.', '<button class="btn btn-gold" onclick="location.reload()">Recarregar</button>')}</div></section>`; return; }
    fillChrome(); updateBadges(); updateAgentLink();
    const acao = new URLSearchParams(location.search).get('acao');
    if (acao) { history.replaceState(null, '', location.pathname + '#/conta?acao=' + encodeURIComponent(acao)); }
    else if (DB.recuperando) { history.replaceState(null, '', location.pathname + '#/conta?acao=senha'); }
    route();
    
  })();
})();
