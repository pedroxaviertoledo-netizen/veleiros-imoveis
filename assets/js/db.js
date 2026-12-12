/* =========================================================
   VELEIROS — camada de dados no Supabase
   Tabelas: config, equipe, imoveis, contatos, perfis
   Fotos: Storage, bucket "imoveis" (público para leitura)
   A chave abaixo é a chave PÚBLICA do projeto; a segurança
   vem das regras RLS definidas no banco.
   ========================================================= */
(function () {
  'use strict';
  const SUPABASE_URL = 'https://igywdhdreachycsetptx.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_y8EIjjheSqj8D6bkdILeHA_Itv-D0wm';
  const BUCKET = 'imoveis';

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });

  const DB = { sb, config: null, imoveis: [], equipe: [], user: null };

  const COLS_IMOVEL = ['id', 'titulo', 'tipo', 'finalidade', 'status', 'destaque', 'lancamento', 'publicado', 'preco', 'condominio', 'iptu', 'area', 'quartos', 'suites', 'banheiros', 'vagas', 'endereco', 'bairro', 'cidade', 'lat', 'lng', 'descricao', 'caracteristicas', 'aceita_financiamento', 'aceita_permuta', 'fotos', 'corretor', 'link_original', 'criado'];
  const COLS_EQUIPE = ['id', 'nome', 'cargo', 'creci', 'telefone', 'whatsapp', 'email', 'foto', 'bio', 'ordem'];

  const traduz = (e) => {
    const m = String((e && (e.message || e.error_description)) || e || '');
    if (/Invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
    if (/Email not confirmed/i.test(m)) return 'Confirme o seu e-mail pelo link que enviamos antes de entrar.';
    if (/User already registered/i.test(m)) return 'Este e-mail já tem cadastro. Use "Entrar".';
    if (/Password should be at least/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
    if (/row-level security|permission denied/i.test(m)) return 'Você não tem permissão para fazer isso. Peça acesso ao administrador.';
    if (/rate limit/i.test(m)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
    if (/Failed to fetch|NetworkError/i.test(m)) return 'Sem conexão com o servidor. Verifique a internet.';
    return m || 'Algo deu errado.';
  };
  const ok = ({ data, error }) => { if (error) throw new Error(traduz(error)); return data; };
  const pick = (o, cols) => Object.fromEntries(cols.filter((c) => o[c] !== undefined).map((c) => [c, o[c]]));
  const num = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v));
  const normImovel = (r) => ({ ...r, preco: num(r.preco), condominio: num(r.condominio), iptu: num(r.iptu), area: num(r.area), caracteristicas: r.caracteristicas || [], fotos: r.fotos || [] });

  // ---------- sessão ----------
  async function carregaUsuario() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { DB.user = null; return null; }
    const u = session.user;
    const { data: perfil } = await sb.from('perfis').select('nome, email, papel').eq('user_id', u.id).maybeSingle();
    const papel = perfil?.papel || 'pendente';
    DB.user = { id: u.id, email: u.email, login: u.email, name: perfil?.nome || u.user_metadata?.nome || u.email.split('@')[0], papel, equipe: papel === 'corretor' || papel === 'admin', admin: papel === 'admin' };
    return DB.user;
  }

  DB.load = async function () {
    await carregaUsuario();
    const [cfg, eq, im] = await Promise.all([
      sb.from('config').select('dados').eq('id', 1).maybeSingle(),
      sb.from('equipe').select('*').order('ordem').order('nome'),
      sb.from('imoveis').select('*').order('criado', { ascending: false }),
    ]);
    DB.config = ok(cfg)?.dados || {};
    DB.equipe = ok(eq) || [];
    DB.imoveis = (ok(im) || []).map(normImovel);
  };

  DB.login = async function (email, senha) {
    ok(await sb.auth.signInWithPassword({ email: email.trim(), password: senha }));
    await DB.load();
    return DB.user;
  };
  DB.signup = async function (nome, email, senha) {
    const data = ok(await sb.auth.signUp({ email: email.trim(), password: senha, options: { data: { nome: nome.trim() } } }));
    // o e-mail já é confirmado no cadastro; se o Supabase não devolveu sessão, entra direto com a senha
    if (!data.session) ok(await sb.auth.signInWithPassword({ email: email.trim(), password: senha }));
    await DB.load();
    return { precisaConfirmar: false };
  };
  DB.logout = async function () { await sb.auth.signOut(); DB.user = null; };
  DB.hasToken = () => false;
  DB.verify = carregaUsuario;
  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') DB.user = null; });

  // ---------- gravação (compara com o estado atual e envia só o que mudou) ----------
  async function sincroniza(tabela, atual, novo, cols) {
    const antes = new Map(atual.map((r) => [String(r.id), JSON.stringify(pick(r, cols))]));
    const ids = new Set(novo.map((r) => String(r.id)));
    const mudou = novo.filter((r) => antes.get(String(r.id)) !== JSON.stringify(pick(r, cols))).map((r) => pick(r, cols));
    const sairam = [...antes.keys()].filter((id) => !ids.has(id));
    if (mudou.length) ok(await sb.from(tabela).upsert(mudou, { onConflict: 'id' }));
    if (sairam.length) ok(await sb.from(tabela).delete().in('id', sairam));
  }
  DB.saveImoveis = async function (list) {
    const limpa = list.map((i) => ({ ...i, lat: i.lat === '' ? null : i.lat, lng: i.lng === '' ? null : i.lng, corretor: i.corretor || null }));
    await sincroniza('imoveis', DB.imoveis, limpa, COLS_IMOVEL);
    DB.imoveis = limpa;
  };
  DB.saveEquipe = async function (list) {
    await sincroniza('equipe', DB.equipe, list, COLS_EQUIPE);
    DB.equipe = list;
  };
  DB.saveConfig = async function (cfg) {
    ok(await sb.from('config').update({ dados: cfg }).eq('id', 1));
    DB.config = cfg;
  };

  // ---------- fotos ----------
  DB.uploadFoto = async function (blob, nome) {
    const path = `fotos/${nome}`;
    ok(await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: false, cacheControl: '31536000' }));
    return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  };
  const marcador = `/storage/v1/object/public/${BUCKET}/`;
  DB.isOwnPhoto = (url) => String(url || '').startsWith(SUPABASE_URL + marcador);
  DB.deleteFile = async function (url) {
    if (!DB.isOwnPhoto(url)) return;
    const path = decodeURIComponent(String(url).split(marcador)[1] || '');
    if (path) ok(await sb.storage.from(BUCKET).remove([path]));
  };

  // ---------- pedidos dos visitantes ----------
  DB.contato = async function (tipo, d = {}) {
    try {
      const tel = String(d.tel || d.telefone || 'não informado').slice(0, 40);
      const { error } = await sb.from('contatos').insert({
        tipo, nome: String(d.nome || 'Visitante').slice(0, 120), telefone: tel.length < 6 ? tel.padEnd(6, ' ') : tel,
        email: d.email ? String(d.email).slice(0, 160) : null, mensagem: d.msg ? String(d.msg).slice(0, 4000) : null,
        imovel_id: d.imovel_id || null, dados: d.dados || {},
      });
      if (error) console.warn('Pedido não registrado:', error.message);
    } catch (e) { console.warn(e); }
  };
  DB.listContatos = async () => ok(await sb.from('contatos').select('*').order('criado', { ascending: false }).limit(300));
  DB.updateContato = async (id, patch) => ok(await sb.from('contatos').update(patch).eq('id', id));
  DB.deleteContato = async (id) => ok(await sb.from('contatos').delete().eq('id', id));

  // ---------- área de recuperação: senha e exclusão (com verificação por link no e-mail) ----------
  const base = () => location.origin + location.pathname;
  DB.enviarLinkSenha = async (email) => ok(await sb.auth.resetPasswordForEmail(String(email).trim(), { redirectTo: base() + '?acao=senha' }));
  DB.enviarLinkExcluir = async () => ok(await sb.auth.signInWithOtp({ email: DB.user.email, options: { shouldCreateUser: false, emailRedirectTo: base() + '?acao=excluir' } }));
  DB.verificadoRecente = async () => {
    const { data: { session } } = await sb.auth.getSession(); if (!session) return false;
    try {
      const claims = JSON.parse(atob(session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return (claims.amr || []).some((a) => ['otp', 'magiclink', 'recovery', 'email_change'].includes(a.method) && Date.now() / 1000 - a.timestamp < 15 * 60);
    } catch { return false; }
  };
  DB.novaSenha = async (senha) => ok(await sb.auth.updateUser({ password: senha }));
  DB.excluirConta = async () => { ok(await sb.rpc('excluir_minha_conta')); await sb.auth.signOut(); DB.user = null; };
  DB.atualizarNome = async (nome) => { ok(await sb.from('perfis').update({ nome: nome.trim() }).eq('user_id', DB.user.id)); DB.user.name = nome.trim(); };
  DB.recuperando = false;
  sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') DB.recuperando = true; });

  // ---------- acessos (admin) ----------
  DB.listPerfis = async () => ok(await sb.from('perfis').select('*').order('criado'));
  DB.setPapel = async (user_id, papel) => ok(await sb.from('perfis').update({ papel }).eq('user_id', user_id));

  DB.nextId = function () {
    const n = DB.imoveis.map((i) => parseInt(String(i.id).replace(/\D/g, ''), 10) || 1000);
    return String(Math.max(1000, ...n) + 1);
  };

  window.DB = DB;
})();
