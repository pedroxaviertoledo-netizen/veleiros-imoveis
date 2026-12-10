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
  const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#DCE3EA"/><g fill="none" stroke="#0C2340" stroke-opacity=".35" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M195 90v105"/><path d="M185 100c-20 22-30 48-35 75h35z"/><path d="M208 105c18 17 30 40 35 70h-35z"/><path d="M140 205c20 11 100 11 120 0"/></g></svg>');

  function filtrar(f) {
    const q = norm(f.q);
    const cod = digits(f.q);
    return publicados().filter((i) =>
      (!f.f || i.finalidade === f.f) && (!f.tipo || i.tipo === f.tipo) && (!f.l || i.lancamento) &&
      (!f.bairro || norm(i.bairro) === norm(f.bairro)) && (!f.cidade || norm(i.cidade) === norm(f.cidade)) &&
      (i.quartos || 0) >= (+f.quartos || 0) && (i.banheiros || 0) >= (+f.banheiros || 0) && (i.vagas || 0) >= (+f.vagas || 0) &&
      (!f.min || Number(i.preco) >= Number(f.min)) && (!f.max || Number(i.preco) <= Number(f.max)) &&
      (!f.area || Number(i.area) >= Number(f.area)) &&
      (!f.fin || i.aceita_financiamento) && (!f.perm || i.aceita_permuta) &&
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
    const fav = favs.has(im.id), c = cmp.includes(im.id);
    return `<article class="card reveal" style="--d:${(i % 3) * 0.07}s">
      <a class="card-media" href="#/imovel/${encodeURIComponent(im.id)}"><img src="${esc(cover(im))}" alt="${esc(im.titulo)}" loading="lazy" onerror="this.src='${PLACEHOLDER}'"></a>
      <div class="card-tags"><span class="tag ${im.finalidade === 'venda' ? 'tag-gold' : 'tag-navy'}">${FIN[im.finalidade] || ''}</span>${im.lancamento ? '<span class="tag tag-light">Lançamento</span>' : ''}${im.status && im.status !== 'disponivel' ? `<span class="tag tag-dark">${STATUS[im.status]}</span>` : ''}</div>
      <button class="card-btn heart ${fav ? 'on' : ''}" data-fav="${esc(im.id)}" aria-label="Favoritar" aria-pressed="${fav}">${ic('heart')}</button>
      <button class="card-btn cmp ${c ? 'on' : ''}" data-cmp="${esc(im.id)}" aria-label="Comparar" title="Comparar">${ic('cols')}</button>
      <a class="card-body" href="#/imovel/${encodeURIComponent(im.id)}">
        <span class="card-code">Cód. ${esc(im.id)}${im.exemplo ? ' · exemplo' : ''}</span>
        <h3 class="card-title">${esc(im.titulo)}</h3>
        <span class="card-loc">${ic('pin')} ${esc(loc(im))}</span>
        <div class="specs">
          ${im.area ? `<span>${ic('area')} ${num(im.area)} m²</span>` : ''}${im.quartos ? `<span>${ic('bed')} ${im.quartos} qto${im.quartos > 1 ? 's' : ''}</span>` : ''}${im.banheiros ? `<span>${ic('bath')} ${im.banheiros}</span>` : ''}${im.vagas ? `<span>${ic('car')} ${im.vagas}</span>` : ''}
        </div>
        <div class="card-price">${priceHtml(im)}</div>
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
    const venda = ordenar(all.filter((i) => i.finalidade === 'venda'), '').slice(0, 6);
    const aluguel = ordenar(all.filter((i) => i.finalidade === 'aluguel'), '').slice(0, 6);
    const dest = all.filter((i) => i.destaque).slice(0, 8);
    const lanc = all.filter((i) => i.lancamento).slice(0, 3);
    const bs = bairros();
    const tiposUsados = [...new Set(all.map((i) => i.tipo))];
    return `
    <section class="hero">
      <div class="hero-bg"><img src="${HERO}" alt="" fetchpriority="high"></div>
      <svg class="hero-waves" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path class="w1" d="M0 60c160-40 320-40 480 0s320 40 480 0 320-40 480 0v60H0z"/><path class="w2" d="M0 80c160-30 320-30 480 0s320 30 480 0 320-30 480 0v40H0z"/></svg>
      <svg class="hero-boat" viewBox="0 0 40 40" aria-hidden="true"><path d="M19 6v20" stroke="#F4EFE6" stroke-width="1.6"/><path d="M17 9C13 13.5 11 18.5 10 24h7z" fill="#F4EFE6" stroke="#F4EFE6" stroke-width="1.2"/><path d="M21.5 10.5c3.6 3.4 6 8 7 13.5h-7z" fill="#C9974B" stroke="#C9974B" stroke-width="1.2"/><path d="M7.5 28.5c4.2 2.3 20.8 2.3 25 0" stroke="#F4EFE6" stroke-width="1.6"/></svg>
      <div class="container hero-in">
        <span class="eyebrow light">Imobiliária Veleiros · Paranaguá – PR</span>
        <h1>${splitWords('Seu próximo endereço')} <em>${splitWords('começa aqui.', 3)}</em></h1>
        <p class="lead">Casas, apartamentos, terrenos e salas para comprar ou alugar em Paranaguá e no litoral. Visita agendada online, contrato digital e assessoria do começo ao fim.</p>
        <form class="search" id="hero-search">
          <div class="seg" role="tablist"><button type="button" class="on" data-fin="venda">Comprar</button><button type="button" data-fin="aluguel">Alugar</button></div>
          <div class="search-fields">
            <label class="sf"><span>Tipo</span><select name="tipo">${opt(Object.fromEntries(Object.entries(TIPOS).filter(([k]) => tiposUsados.includes(k))), '', 'Todos os tipos')}</select></label>
            <label class="sf"><span>Bairro</span><select name="bairro">${optList(bs, '', 'Todos os bairros')}</select></label>
            <label class="sf sf-grow"><span>Endereço ou código</span><input name="q" placeholder="Ex.: Costeira, piscina ou VL-1001"></label>
            <button class="btn btn-gold btn-lg" type="submit">${ic('search')} Buscar</button>
          </div>
        </form>
        <div class="hero-chips">${['Casa com piscina', 'Vista para o mar', 'Aceita financiamento', 'Mobiliado'].map((t) => `<a href="#/imoveis?q=${encodeURIComponent(t === 'Aceita financiamento' ? '' : t.replace('Casa com ', ''))}${t === 'Aceita financiamento' ? '&fin=1' : ''}">${t}</a>`).join('')}</div>
      </div>
    </section>

    <section class="trust">
      <div class="container trust-in">
        <div class="trust-item reveal"><b data-count="${all.length}">0</b><span>imóveis disponíveis</span></div>
        <div class="trust-item reveal" style="--d:.06s"><b data-count="${all.filter((i) => i.finalidade === 'venda').length}">0</b><span>à venda</span></div>
        <div class="trust-item reveal" style="--d:.12s"><b data-count="${all.filter((i) => i.finalidade === 'aluguel').length}">0</b><span>para alugar</span></div>
        <div class="trust-item reveal" style="--d:.18s"><b data-count="100" data-suffix="%">0</b><span>processo digital</span></div>
      </div>
    </section>

    ${dest.length ? `<section class="section">
      <div class="container">
        <div class="sec-head reveal"><div><span class="eyebrow">Selecionados pela equipe</span><h2>Imóveis em destaque</h2></div>
          <div class="car-nav"><button class="icon-btn" data-car="-1" aria-label="Anterior">${ic('left')}</button><button class="icon-btn" data-car="1" aria-label="Próximo">${ic('right')}</button></div></div>
        <div class="feat-track" id="feat">${dest.map((im) => `<a class="feat" href="#/imovel/${encodeURIComponent(im.id)}"><img src="${esc(cover(im))}" alt="${esc(im.titulo)}" loading="lazy" onerror="this.src='${PLACEHOLDER}'"><div class="feat-body"><span class="tag ${im.finalidade === 'venda' ? 'tag-gold' : 'tag-navy'}">${FIN[im.finalidade]}</span><h3>${esc(im.titulo)}</h3><div class="feat-meta"><span>${ic('pin')} ${esc(loc(im))}</span><b>${priceHtml(im)}</b></div></div></a>`).join('')}</div>
      </div>
    </section>` : ''}

    <section class="section ${dest.length ? 'pt0' : ''}">
      <div class="container">
        <div class="sec-head reveal"><div><span class="eyebrow">Comprar</span><h2>Melhores imóveis à venda</h2></div><a class="link-arrow" href="#/imoveis?f=venda">Ver todos à venda ${ic('arrow')}</a></div>
        <div class="grid">${venda.map(card).join('') || empty('Nenhum imóvel à venda no momento', 'Fale com a equipe — temos novidades chegando.')}</div>
      </div>
    </section>

    <section class="section band">
      <div class="container">
        <div class="sec-head reveal"><div><span class="eyebrow">Alugar</span><h2>Melhores imóveis para locação</h2></div><a class="link-arrow" href="#/imoveis?f=aluguel">Ver todos para alugar ${ic('arrow')}</a></div>
        <div class="grid">${aluguel.map(card).join('') || empty('Nenhum imóvel para alugar no momento', 'Deixe seu pedido e avisamos quando surgir.')}</div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="sec-head reveal center"><div><span class="eyebrow">Por que a Veleiros</span><h2>Do primeiro clique à chave na mão</h2></div></div>
        <div class="adv">
          ${[['cal', 'Visita agendada online', 'Escolha dia e horário pelo site e receba a confirmação do corretor.'],
             ['sign', 'Contrato digital', 'Assine o contrato de locação de onde estiver, com validade jurídica.'],
             ['digital', 'Processo 100% digital', 'Documentos, propostas e aprovações sem papelada nem filas.'],
             ['calc', 'Financiamento facilitado', 'Simulação gratuita e assessoria para conseguir as melhores taxas.'],
             ['scale', 'Assessoria jurídica gratuita', 'Análise de documentação e contratos para negociar com segurança.'],
             ['broadcast', 'Anúncio em vários portais', 'Seu imóvel divulgado nos principais portais imobiliários do país.']]
            .map(([i, t, d], k) => `<div class="adv-item reveal" style="--d:${(k % 3) * 0.07}s"><div class="adv-ic">${ic(i)}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}
        </div>
      </div>
    </section>

    ${lanc.length ? `<section class="section pt0"><div class="container"><div class="launch reveal">
      <div class="launch-txt"><span class="eyebrow light">Lançamentos</span><h2>Imóveis novos, prontos para morar ou na planta</h2><p>Condições especiais e financiamento direto com o banco. Conheça antes de todo mundo.</p><a class="btn btn-gold" href="#/imoveis?l=1">Ver lançamentos ${ic('arrow')}</a></div>
      <div class="launch-list">${lanc.map((im) => `<a href="#/imovel/${encodeURIComponent(im.id)}" class="launch-item"><img src="${esc(cover(im))}" alt="" loading="lazy"><span><b>${esc(im.titulo)}</b><small>${esc(loc(im))} · ${priceTxt(im)}</small></span></a>`).join('')}</div>
    </div></div></section>` : ''}

    ${bs.length ? `<section class="section pt0"><div class="container">
      <div class="sec-head reveal"><div><span class="eyebrow">Buscas populares</span><h2>Explore por bairro</h2></div></div>
      ${hoodsHtml(bs)}
    </div></section>` : ''}

    <section class="section pt0"><div class="container"><div class="cta-split">
      <div class="cta-box navy reveal"><span class="eyebrow light">Proprietário</span><h2>Quer vender ou alugar seu imóvel?</h2><p>Avaliação, fotos, anúncio nos principais portais e acompanhamento até a assinatura.</p><a class="btn btn-gold" href="#/anunciar">Anunciar meu imóvel ${ic('arrow')}</a></div>
      <div class="cta-box reveal" style="--d:.08s"><span class="eyebrow">Não encontrou?</span><h2>Encomende o imóvel ideal</h2><p>Diga o que procura e nossos corretores buscam para você.</p>
        <form class="form" id="encomenda-form">
          <div class="row2"><div class="field"><label>Nome</label><input name="nome" required autocomplete="name"></div><div class="field"><label>Telefone / WhatsApp</label><input name="tel" required inputmode="tel" autocomplete="tel"></div></div>
          <div class="field"><label>O que você procura?</label><textarea name="msg" rows="3" required placeholder="Ex.: casa com 3 quartos na Costeira, até R$ 600 mil"></textarea></div>
          <button class="btn btn-navy" type="submit">${ic('wa')} Enviar pelo WhatsApp</button>
        </form>
      </div>
    </div></div></section>`;
  }
  function mountHome() {
    countUp();
    let fin = 'venda';
    const f = $('#hero-search');
    $$('.seg button', f).forEach((b) => b.addEventListener('click', () => { fin = b.dataset.fin; $$('.seg button', f).forEach((x) => x.classList.toggle('on', x === b)); }));
    f.addEventListener('submit', (e) => {
      e.preventDefault(); const d = new FormData(f); const p = new URLSearchParams({ f: fin });
      ['tipo', 'bairro', 'q'].forEach((k) => d.get(k) && p.set(k, d.get(k).trim()));
      location.hash = '#/imoveis?' + p;
    });
    const tr = $('#feat');
    $$('[data-car]').forEach((b) => b.addEventListener('click', () => tr.scrollBy({ left: +b.dataset.car * (tr.querySelector('.feat')?.offsetWidth + 20 || 400), behavior: 'smooth' })));
    $('#encomenda-form')?.addEventListener('submit', (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
      window.open(waLink(C().whatsapp, `Olá, Veleiros! Gostaria de encomendar um imóvel.\n\nNome: ${d.nome}\nTelefone: ${d.tel}\nProcuro: ${d.msg}`), '_blank', 'noopener');
      e.target.reset(); toast('Abrimos o WhatsApp com seu pedido.');
    });
  }

  // ---------- catálogo ----------
  function pageImoveis(p) {
    const f = Object.fromEntries(p);
    const list = ordenar(filtrar(f), f.ord);
    const titulo = f.l ? 'Lançamentos' : f.f === 'venda' ? 'Imóveis à venda' : f.f === 'aluguel' ? 'Imóveis para alugar' : 'Todos os imóveis';
    const carSel = (f.car || '').split(',').filter(Boolean);
    const ativos = ['tipo', 'bairro', 'cidade', 'quartos', 'banheiros', 'vagas', 'min', 'max', 'area', 'fin', 'perm', 'car', 'q', 'l'].filter((k) => f[k]).length;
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
          <div class="field"><label>Endereço, palavra ou código</label><div class="input-ic">${ic('search')}<input name="q" value="${esc(f.q || '')}" placeholder="Ex.: VL-1004"></div></div>
          <div class="field"><label>Tipo</label><select name="tipo">${opt(TIPOS, f.tipo, 'Todos')}</select></div>
          <div class="row2"><div class="field"><label>Cidade</label><select name="cidade">${optList(cidades(), f.cidade, 'Todas')}</select></div><div class="field"><label>Bairro</label><select name="bairro">${optList(bairros(), f.bairro, 'Todos')}</select></div></div>
          <div class="field"><label>Valor ${f.f === 'aluguel' ? '(aluguel)' : ''}</label><div class="row2"><input name="min" inputmode="numeric" placeholder="Mínimo" value="${esc(f.min || '')}"><input name="max" inputmode="numeric" placeholder="Máximo" value="${esc(f.max || '')}"></div></div>
          <div class="field"><label>Área útil mínima (m²)</label><input name="area" inputmode="numeric" value="${esc(f.area || '')}"></div>
          ${n('quartos', 'Quartos')}${n('banheiros', 'Banheiros')}${n('vagas', 'Vagas')}
          <div class="field"><label>Condições</label>
            <label class="check"><input type="checkbox" name="fin" value="1" ${f.fin ? 'checked' : ''}> Aceita financiamento</label>
            <label class="check"><input type="checkbox" name="perm" value="1" ${f.perm ? 'checked' : ''}> Aceita permuta</label></div>
          <details class="field" ${carSel.length ? 'open' : ''}><summary>Características ${carSel.length ? `(${carSel.length})` : ''}</summary><div class="chips-check">${CARACTERISTICAS.map((c) => `<label><input type="checkbox" name="car" value="${esc(c)}" ${carSel.includes(c) ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}</div></details>
          <input type="hidden" name="f" value="${esc(f.f || '')}"><input type="hidden" name="l" value="${esc(f.l || '')}"><input type="hidden" name="ord" value="${esc(f.ord || '')}">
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
    if (!im || (im.publicado === false && !DB.user)) return notFound('Imóvel não encontrado', 'Ele pode ter sido vendido, alugado ou retirado do site.');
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
          ${DB.user ? `<a class="btn btn-navy btn-sm" href="#/corretor/editar/${encodeURIComponent(im.id)}">${ic('edit')} Editar</a>` : ''}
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
          <a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="${waLink(ag.whatsapp, msg)}">${ic('wa')} Tenho interesse</a>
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
    <div class="mobile-cta"><div><small>${im.finalidade === 'venda' ? 'Venda' : 'Aluguel'}</small><b>${priceHtml(im)}</b></div><a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(ag.whatsapp, msg)}">${ic('wa')} Interesse</a><button class="btn btn-navy" data-visita>${ic('cal')}</button></div>`;
  }
  function mountImovel(id) {
    const im = byId(id); if (!im) return;
    const fotos = (im.fotos || []).length ? im.fotos : [PLACEHOLDER];
    $$('[data-photo]').forEach((b) => b.addEventListener('click', () => lightbox(fotos, +b.dataset.photo, im.titulo)));
    $$('[data-visita]').forEach((b) => b.addEventListener('click', () => agendar(im)));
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
  function pageLogin() {
    const r = C().repo;
    return `<section class="section"><div class="container"><div class="panel login reveal">
      <div class="login-ic">${ic('key')}</div>
      <h1>Área do corretor</h1>
      <p class="muted">Cadastre e edite imóveis, fotos e a equipe. As alterações são gravadas no banco de dados do site e entram no ar em cerca de 1 minuto.</p>
      <form class="form" id="login-form">
        <div class="field"><label>Token de acesso do GitHub</label><input name="token" type="password" required autocomplete="off" placeholder="github_pat_…"></div>
        <button class="btn btn-navy btn-block" type="submit">Entrar</button>
      </form>
      <details class="help"><summary>Como conseguir um token?</summary><ol>
        <li>Entre na sua conta do GitHub (ela precisa ter acesso ao repositório <b>${esc(r.owner)}/${esc(r.name)}</b>).</li>
        <li>Abra <a target="_blank" rel="noopener" href="https://github.com/settings/personal-access-tokens/new">Settings → Developer settings → Fine-grained tokens → Generate new token</a>.</li>
        <li>Em <b>Repository access</b>, escolha <i>Only select repositories</i> → <b>${esc(r.name)}</b>.</li>
        <li>Em <b>Permissions → Contents</b>, escolha <b>Read and write</b>. Gere o token e cole aqui.</li>
      </ol><p class="muted small">O token fica salvo só neste navegador. Em computador compartilhado, clique em <b>Sair</b> ao terminar.</p></details>
    </div></div></section>`;
  }
  function mountLogin() {
    $('#login-form').addEventListener('submit', async (e) => {
      e.preventDefault(); const b = $('button', e.target); b.disabled = true; b.textContent = 'Verificando…';
      try { await DB.login(e.target.token.value); toast(`Bem-vindo, ${DB.user.name}!`); route(); updateAgentLink(); }
      catch (err) { toast(err.message, 'err'); b.disabled = false; b.textContent = 'Entrar'; }
    });
  }

  function pagePainel(p) {
    const tab = p.get('aba') || 'imoveis';
    const q = norm(p.get('q') || '');
    const ims = ordenar(DB.imoveis, '').filter((i) => !q || norm(`${i.id} ${i.titulo} ${i.bairro}`).includes(q));
    const exemplos = DB.imoveis.filter((i) => i.exemplo).length;
    return `<section class="page-head dash-head"><div class="container dash-top">
      <div class="dash-user"><img class="avatar lg" src="${esc(DB.user.avatar_url)}" alt=""><div><span class="eyebrow">Área do corretor</span><h1>Olá, ${esc(DB.user.name.split(' ')[0])}</h1><span class="muted small">Conectado como @${esc(DB.user.login)} · banco: ${esc(C().repo.owner)}/${esc(C().repo.name)}</span></div></div>
      <div class="btn-row"><a class="btn btn-gold" href="#/corretor/novo">${ic('plus')} Novo imóvel</a><button class="btn btn-ghost" data-logout>${ic('logout')} Sair</button></div>
    </div>
    <div class="container"><nav class="tabs">${[['imoveis', 'Imóveis', 'home'], ['equipe', 'Equipe', 'users'], ['config', 'Configurações', 'gear']].map(([k, l, i]) => `<a class="${tab === k ? 'on' : ''}" href="#/corretor?aba=${k}">${ic(i)} ${l}</a>`).join('')}</nav></div></section>
    <section class="section pt-sm"><div class="container">
      ${tab === 'imoveis' ? `
        <div class="kpis">${[['Publicados', DB.imoveis.filter((i) => i.publicado !== false).length], ['À venda', DB.imoveis.filter((i) => i.finalidade === 'venda').length], ['Para alugar', DB.imoveis.filter((i) => i.finalidade === 'aluguel').length], ['Ocultos', DB.imoveis.filter((i) => i.publicado === false).length]].map(([l, n]) => `<div class="panel kpi"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
        ${exemplos ? `<div class="note">Há <b>${exemplos}</b> imóve${exemplos === 1 ? 'l' : 'is'} de exemplo no site. <button class="btn btn-ghost btn-sm" data-rm-exemplos>${ic('trash')} Remover exemplos</button></div>` : ''}
        <form class="dash-search" id="dash-q"><div class="input-ic">${ic('search')}<input name="q" value="${esc(p.get('q') || '')}" placeholder="Buscar por código, título ou bairro"></div></form>
        <div class="list">${ims.map((i) => `<div class="list-item ${i.publicado === false ? 'off' : ''}">
          <img src="${esc(cover(i))}" alt="" onerror="this.src='${PLACEHOLDER}'">
          <div class="li-body"><b>${esc(i.titulo)}</b><span class="muted small">${esc(i.id)} · ${FIN[i.finalidade]} · ${esc(loc(i))} · ${priceTxt(i)}</span>
            <span class="li-tags">${i.publicado === false ? '<span class="tag tag-dark">Oculto</span>' : '<span class="tag tag-ok">No ar</span>'}${i.destaque ? '<span class="tag tag-gold">Destaque</span>' : ''}${i.lancamento ? '<span class="tag tag-light">Lançamento</span>' : ''}${i.status !== 'disponivel' ? `<span class="tag tag-light">${STATUS[i.status] || ''}</span>` : ''}${i.exemplo ? '<span class="tag tag-light">Exemplo</span>' : ''}</span></div>
          <div class="li-actions">
            <button class="icon-btn sm" title="${i.publicado === false ? 'Publicar' : 'Ocultar'}" data-toggle-pub="${esc(i.id)}">${ic(i.publicado === false ? 'eye' : 'eyeoff')}</button>
            <button class="icon-btn sm ${i.destaque ? 'gold' : ''}" title="Destaque" data-toggle-dest="${esc(i.id)}">${ic('star')}</button>
            <a class="icon-btn sm" title="Ver" href="#/imovel/${encodeURIComponent(i.id)}">${ic('arrow')}</a>
            <a class="icon-btn sm" title="Editar" href="#/corretor/editar/${encodeURIComponent(i.id)}">${ic('edit')}</a>
            <button class="icon-btn sm danger" title="Excluir" data-del="${esc(i.id)}">${ic('trash')}</button>
          </div></div>`).join('') || empty('Nenhum imóvel', 'Cadastre o primeiro imóvel da Veleiros.', '<a class="btn btn-gold" href="#/corretor/novo">Novo imóvel</a>')}</div>` : ''}
      ${tab === 'equipe' ? `<div class="sec-head"><div><h2 class="h3">Corretores</h2><p class="muted small">Aparecem na página da equipe e como responsáveis pelos imóveis.</p></div><button class="btn btn-navy" data-membro="">${ic('plus')} Adicionar</button></div>
        <div class="list">${DB.equipe.map((m) => `<div class="list-item">${avatar(m, 'lg')}<div class="li-body"><b>${esc(m.nome)}</b><span class="muted small">${esc(m.cargo || '')}${m.creci ? ' · ' + esc(m.creci) : ''} · ${DB.imoveis.filter((i) => i.corretor === m.id).length} imóveis</span></div><div class="li-actions"><button class="icon-btn sm" data-membro="${esc(m.id)}">${ic('edit')}</button>${m.id !== 'central' ? `<button class="icon-btn sm danger" data-del-membro="${esc(m.id)}">${ic('trash')}</button>` : ''}</div></div>`).join('')}</div>` : ''}
      ${tab === 'config' ? configForm() : ''}
    </div></section>`;
  }
  function configForm() {
    const c = C();
    return `<div class="panel"><form class="form" id="cfg-form"><h2 class="h3">Dados da imobiliária</h2>
      <div class="row2"><div class="field"><label>WhatsApp principal (com DDI e DDD, só números)</label><input name="whatsapp" value="${esc(c.whatsapp)}"></div><div class="field"><label>E-mail</label><input name="email" value="${esc(c.email)}"></div></div>
      <div class="field"><label>Telefones (um por linha)</label><textarea name="telefones" rows="4">${esc(c.telefones.join('\n'))}</textarea></div>
      <div class="field"><label>Endereço</label><input name="endereco" value="${esc(c.endereco)}"></div>
      <div class="row3"><div class="field"><label>CRECI</label><input name="creci" value="${esc(c.creci)}"></div><div class="field"><label>Latitude do escritório</label><input name="lat" value="${esc(c.mapa.lat)}"></div><div class="field"><label>Longitude</label><input name="lng" value="${esc(c.mapa.lng)}"></div></div>
      <div class="field"><label>Horários (um por linha: "Dia | Horário")</label><textarea name="horarios" rows="3">${esc(c.horarios.map((h) => h.join(' | ')).join('\n'))}</textarea></div>
      <div class="field"><label>Juros ao ano usados no simulador (%)</label><input name="taxa" value="${esc(String(c.taxa_juros_anual).replace('.', ','))}"></div>
      <button class="btn btn-navy" type="submit">Salvar configurações</button></form></div>`;
  }
  async function salvar(fn, msg, okMsg = 'Salvo! O site atualiza em cerca de 1 minuto.') {
    const ov = document.createElement('div'); ov.className = 'saving'; ov.innerHTML = `<div class="spinner"></div><span>${esc(msg)}</span>`; document.body.append(ov);
    try { await fn((t) => { $('span', ov).textContent = t; }); toast(okMsg); return true; }
    catch (e) { console.error(e); toast(e.message || 'Não foi possível salvar.', 'err'); return false; }
    finally { ov.remove(); }
  }
  function mountPainel(p) {
    $('[data-logout]').addEventListener('click', () => { DB.logout(); updateAgentLink(); DB.load().then(route); toast('Você saiu da Área do corretor.'); });
    $('#dash-q')?.addEventListener('submit', (e) => { e.preventDefault(); location.hash = '#/corretor?aba=imoveis&q=' + encodeURIComponent(e.target.q.value); });
    const upd = (id, patch, msg) => salvar(async () => { const list = DB.imoveis.map((i) => (i.id === id ? { ...i, ...patch, atualizado: new Date().toISOString() } : i)); await DB.saveImoveis(list, msg); }, 'Salvando…').then(route);
    $$('[data-toggle-pub]').forEach((b) => b.addEventListener('click', () => { const im = byId(b.dataset.togglePub); upd(im.id, { publicado: im.publicado === false }, `${im.publicado === false ? 'Publica' : 'Oculta'} ${im.id}`); }));
    $$('[data-toggle-dest]').forEach((b) => b.addEventListener('click', () => { const im = byId(b.dataset.toggleDest); upd(im.id, { destaque: !im.destaque }, `Destaque ${im.id}`); }));
    $$('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const im = byId(b.dataset.del);
      const box = openModal(`<h3>Excluir imóvel?</h3><p class="muted"><b>${esc(im.id)}</b> — ${esc(im.titulo)} será removido do site, junto com as fotos enviadas. Isso não pode ser desfeito pelo site.</p><p class="muted small">Se ele só foi vendido ou alugado, prefira mudar o status ou ocultar.</p><div class="btn-row end"><button class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-danger" id="del-ok">${ic('trash')} Excluir</button></div>`);
      $('#del-ok', box).onclick = async () => { closeModal(); await salvar(async (st) => { await DB.saveImoveis(DB.imoveis.filter((i) => i.id !== im.id), `Exclui ${im.id}`); for (const f of im.fotos || []) if (String(f).startsWith('data/fotos/')) { st('Removendo fotos…'); try { await DB.deleteFile(f, `Remove foto de ${im.id}`); } catch {} } }, 'Excluindo…', 'Imóvel excluído.'); route(); };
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
      const cfg = { ...C(), whatsapp: digits(d.whatsapp), email: d.email.trim(), telefones: d.telefones.split('\n').map((s) => s.trim()).filter(Boolean), endereco: d.endereco.trim(), creci: d.creci.trim(), mapa: { lat: parseFloat(d.lat) || C().mapa.lat, lng: parseFloat(d.lng) || C().mapa.lng }, horarios: d.horarios.split('\n').map((l) => l.split('|').map((s) => s.trim())).filter((x) => x[0]), taxa_juros_anual: parseFloat(String(d.taxa).replace(',', '.')) || 10.5 };
      if (await salvar(() => DB.saveConfig(cfg, 'Atualiza configurações'), 'Salvando…')) { fillChrome(); route(); }
    });
  }
  function editarMembro(id) {
    const m = DB.equipe.find((x) => x.id === id) || { id: '', nome: '', cargo: 'Corretor(a)', creci: '', telefone: '', whatsapp: '', email: '', github: '', foto: '', bio: '' };
    const box = openModal(`<h3>${id ? 'Editar' : 'Adicionar'} corretor</h3><form class="form" id="m-form">
      <div class="field"><label>Nome</label><input name="nome" required value="${esc(m.nome)}"></div>
      <div class="row2"><div class="field"><label>Cargo</label><input name="cargo" value="${esc(m.cargo)}"></div><div class="field"><label>CRECI</label><input name="creci" value="${esc(m.creci)}"></div></div>
      <div class="row2"><div class="field"><label>Telefone</label><input name="telefone" value="${esc(m.telefone)}"></div><div class="field"><label>WhatsApp (55 + DDD + número)</label><input name="whatsapp" value="${esc(m.whatsapp)}"></div></div>
      <div class="row2"><div class="field"><label>E-mail</label><input name="email" type="email" value="${esc(m.email)}"></div><div class="field"><label>Usuário do GitHub (opcional)</label><input name="github" value="${esc(m.github)}"></div></div>
      <div class="field"><label>Foto</label><input name="foto_file" type="file" accept="image/*"></div>
      <div class="field"><label>Apresentação</label><textarea name="bio" rows="3">${esc(m.bio)}</textarea></div>
      <div class="btn-row end"><button type="button" class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-navy" type="submit">Salvar</button></div></form>`);
    $('#m-form', box).addEventListener('submit', async (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); const file = e.target.foto_file.files[0];
      closeModal();
      await salvar(async (st) => {
        const novo = { ...m, nome: d.nome.trim(), cargo: d.cargo.trim(), creci: d.creci.trim(), telefone: d.telefone.trim(), whatsapp: digits(d.whatsapp), email: d.email.trim(), github: d.github.trim(), bio: d.bio.trim() };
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
    const v = im || { id: DB.nextId(), titulo: '', tipo: 'casa', finalidade: 'venda', status: 'disponivel', destaque: false, lancamento: false, preco: '', condominio: '', iptu: '', area: '', quartos: '', suites: '', banheiros: '', vagas: '', endereco: '', bairro: '', cidade: 'Paranaguá', lat: '', lng: '', descricao: '', caracteristicas: [], aceita_financiamento: true, aceita_permuta: false, fotos: [], corretor: (DB.equipe.find((m) => m.github && m.github.toLowerCase() === DB.user.login.toLowerCase()) || DB.equipe[0] || {}).id, publicado: true };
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
        for (const f of antigo?.fotos || []) if (String(f).startsWith('data/fotos/') && !urls.includes(f)) { try { await DB.deleteFile(f, `Remove foto de ${codigo}`); } catch {} }
      }, 'Salvando…', id ? 'Alterações salvas! O site atualiza em cerca de 1 minuto.' : 'Imóvel cadastrado! Ele entra no ar em cerca de 1 minuto.');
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
    if (!a) { html = pageHome(); mount = mountHome; }
    else if (a === 'imoveis') { html = pageImoveis(params); mount = () => mountImoveis(params); nav = params.get('l') ? 'lancamentos' : params.get('f') || ''; }
    else if (a === 'imovel' && b) { html = pageImovel(b); mount = () => mountImovel(b); nav = byId(b)?.finalidade || ''; }
    else if (a === 'financiamento') { html = pageFinanciamento(); mount = mountSimulador; nav = a; }
    else if (a === 'anunciar') { html = pageAnunciar(); mount = mountAnunciar; nav = a; }
    else if (a === 'contato') { html = pageContato(params); mount = mountContato; nav = a; }
    else if (a === 'equipe') html = pageEquipe();
    else if (a === 'favoritos') html = pageFavoritos();
    else if (a === 'comparar') html = pageComparar();
    else if (a === 'privacidade') html = pagePrivacidade();
    else if (a === 'corretor') {
      if (!DB.user) { html = pageLogin(); mount = mountLogin; }
      else if (b === 'novo') { html = pageForm(null); mount = () => mountForm(null); }
      else if (b === 'editar' && c) { html = pageForm(c); mount = () => mountForm(c); }
      else { html = pagePainel(params); mount = () => mountPainel(params); }
    } else html = notFound();
    app.innerHTML = html;
    document.body.classList.toggle('agent-mode', a === 'corretor');
    $$('#nav-links [data-nav]').forEach((l) => l.classList.toggle('active', l.dataset.nav === nav));
    closeMenu(); mount(); reveal(); renderCmpBar();
    app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter');
    const prev = route.last; route.last = a + '/' + (b || '');
    if (prev !== route.last) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); }
  }

  // ---------- eventos globais ----------
  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-fav]');
    if (f) { e.preventDefault(); const on = toggleFav(f.dataset.fav); $$(`[data-fav="${CSS.escape(f.dataset.fav)}"]`).forEach((x) => { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); const s = $('span', x); if (s) s.textContent = on ? 'Salvo' : 'Salvar'; }); if (location.hash.startsWith('#/favoritos')) route(); return; }
    const c = e.target.closest('[data-cmp]');
    if (c) { e.preventDefault(); const on = toggleCmp(c.dataset.cmp); $$(`[data-cmp="${CSS.escape(c.dataset.cmp)}"]`).forEach((x) => x.classList.toggle('on', on)); if (location.hash.startsWith('#/comparar')) route(); return; }
    if (e.target.closest('[data-cmp-clear]')) { cmp = []; ls.set('vel_cmp', cmp); renderCmpBar(); $$('[data-cmp].on').forEach((x) => x.classList.remove('on')); }
  });
  const menuBtn = $('#menu-btn');
  const setMenuTop = () => document.documentElement.style.setProperty('--menu-top', Math.max(0, $('.topbar').getBoundingClientRect().bottom) + $('#header').offsetHeight + 'px');
  function closeMenu() { $('#nav-links').classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'Abrir menu'); document.body.classList.remove('menu-open'); }
  function openMenu() { $('#header').classList.remove('hide'); setMenuTop(); $('#nav-links').classList.add('open'); menuBtn.setAttribute('aria-expanded', 'true'); menuBtn.setAttribute('aria-label', 'Fechar menu'); document.body.classList.add('menu-open'); }
  menuBtn.addEventListener('click', () => ($('#nav-links').classList.contains('open') ? closeMenu() : openMenu()));
  $('#nav-links').addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { closeMenu(); menuBtn.focus(); } });
  addEventListener('resize', () => { if (innerWidth > 1020) closeMenu(); else if (document.body.classList.contains('menu-open')) setMenuTop(); });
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
    const hb = $('.hero-bg'); if (hb && !reduce && y < innerHeight * 1.2) hb.style.setProperty('--hy', (y * 0.35).toFixed(1) + 'px');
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
  function fillChrome() {
    const c = C();
    $$('[data-cfg="endereco"]').forEach((el) => (el.textContent = c.endereco));
    $$('[data-cfg="telefone"]').forEach((el) => (el.textContent = c.telefones[0]));
    $$('[data-cfg="creci"]').forEach((el) => (el.textContent = c.creci));
    $$('[data-tel]').forEach((el) => (el.href = 'tel:' + digits(c.telefones[0])));
    $('#wa-float').href = waLink(c.whatsapp, 'Olá, Veleiros! Vim pelo site e gostaria de atendimento.');
    $('#menu-wa').href = $('#wa-float').href;
    $('#menu-tel').href = 'tel:' + digits(c.telefones[0]); $('#menu-tel').textContent = 'Ligar: ' + c.telefones[0];
    $('#f-contato').innerHTML = `${c.telefones.map((t) => `<a href="tel:${digits(t)}">${esc(t)}</a>`).join('')}<a href="mailto:${esc(c.email)}">${esc(c.email)}</a><p>${esc(c.endereco)}</p><p class="f-hours">${c.horarios.map(([d, h]) => `${esc(d)}: ${esc(h)}`).join('<br>')}</p>`;
    $('#year').textContent = new Date().getFullYear();
  }

  // ---------- início ----------
  (async function start() {
    try { await DB.load(); }
    catch (e) { console.error(e); app.innerHTML = `<section class="section"><div class="container">${empty('Não foi possível carregar os imóveis', 'Verifique sua conexão e recarregue a página.', '<button class="btn btn-gold" onclick="location.reload()">Recarregar</button>')}</div></section>`; return; }
    fillChrome(); updateBadges(); updateAgentLink(); route();
    if (DB.hasToken() && !DB.user) toast('Sua sessão de corretor expirou. Entre novamente.', 'err');
  })();
})();
