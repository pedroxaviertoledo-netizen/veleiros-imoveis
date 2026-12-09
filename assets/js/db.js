/* =========================================================
   VELEIROS — banco de dados no próprio repositório GitHub
   Leitura: arquivos data/*.json publicados no GitHub Pages.
   Escrita (corretores): API do GitHub com token pessoal;
   cada alteração vira um commit e o Pages republica sozinho.
   ========================================================= */
(function () {
  'use strict';
  const TOKEN_KEY = 'vel_gh_token';
  const API = 'https://api.github.com';

  const DB = {
    config: null,
    imoveis: [],
    equipe: [],
    user: null,       // { login, name, avatar_url } quando um corretor entra
    fresh: false,     // true quando os dados vieram direto do repositório (API)
  };

  // ---------- utilidades ----------
  const b64encode = (str) => {
    const bytes = new TextEncoder().encode(str);
    let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  };
  const b64decode = (b64) => {
    const bin = atob(b64.replace(/\n/g, ''));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  };
  const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } };
  const setToken = (t) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch {} };
  const repo = () => DB.config.repo;

  async function gh(path, opts = {}) {
    const token = getToken();
    const res = await fetch(API + path, {
      ...opts,
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        ...(opts.headers || {}),
      },
      cache: 'no-store',
    });
    if (!res.ok) {
      let msg = 'Erro ' + res.status;
      try { const j = await res.json(); if (j.message) msg = j.message; } catch {}
      const err = new Error(traduz(res.status, msg)); err.status = res.status; throw err;
    }
    return res.status === 204 ? null : res.json();
  }
  function traduz(status, msg) {
    if (status === 401) return 'Token inválido ou expirado. Gere um novo token no GitHub.';
    if (status === 403 && /rate limit/i.test(msg)) return 'Limite de acessos ao GitHub atingido. Tente de novo em alguns minutos.';
    if (status === 403) return 'Este token não tem permissão para alterar o repositório.';
    if (status === 404) return 'Repositório ou arquivo não encontrado (confira se o token tem acesso a ele).';
    if (status === 409) return 'Outra pessoa salvou ao mesmo tempo. Recarregue e tente de novo.';
    if (status === 422) return 'O GitHub recusou os dados enviados: ' + msg;
    return msg;
  }

  // lê um arquivo JSON do repositório pela API (sempre atualizado)
  async function readRepoJson(path) {
    const r = repo();
    const j = await gh(`/repos/${r.owner}/${r.name}/contents/${path}?ref=${r.branch}`);
    return { data: JSON.parse(b64decode(j.content)), sha: j.sha };
  }
  // grava um arquivo (texto ou base64) no repositório
  async function putFile(path, contentB64, message, sha) {
    const r = repo();
    return gh(`/repos/${r.owner}/${r.name}/contents/${path}`, {
      method: 'PUT',
      body: JSON.stringify({ message, content: contentB64, branch: r.branch, ...(sha ? { sha } : {}) }),
    });
  }
  async function getSha(path) {
    const r = repo();
    try { const j = await gh(`/repos/${r.owner}/${r.name}/contents/${path}?ref=${r.branch}`); return j.sha; }
    catch (e) { if (e.status === 404) return null; throw e; }
  }
  // grava um JSON relendo o sha mais recente (evita conflito)
  async function writeJson(path, data, message) {
    const sha = await getSha(path);
    return putFile(path, b64encode(JSON.stringify(data, null, 1) + '\n'), message, sha);
  }

  // ---------- carga ----------
  async function loadPublic(file) {
    const r = await fetch(`data/${file}?v=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) throw new Error('Não foi possível carregar ' + file);
    return r.json();
  }

  DB.load = async function () {
    DB.config = await loadPublic('config.json');
    if (getToken()) {
      try {
        await DB.verify();
        const [im, eq] = await Promise.all([readRepoJson('data/imoveis.json'), readRepoJson('data/equipe.json')]);
        DB.imoveis = im.data; DB.equipe = eq.data; DB.fresh = true;
        return;
      } catch (e) { console.warn('Leitura pela API falhou, usando arquivos publicados.', e); }
    }
    const [im, eq] = await Promise.all([loadPublic('imoveis.json'), loadPublic('equipe.json')]);
    DB.imoveis = im; DB.equipe = eq; DB.fresh = false;
  };

  // ---------- sessão do corretor ----------
  DB.verify = async function () {
    const r = repo();
    const [user, rp] = await Promise.all([gh('/user'), gh(`/repos/${r.owner}/${r.name}`)]);
    if (!rp.permissions || !rp.permissions.push) { const e = new Error('Este token não tem permissão de escrita no repositório da Veleiros.'); e.status = 403; throw e; }
    DB.user = { login: user.login, name: user.name || user.login, avatar_url: user.avatar_url, admin: !!rp.permissions.admin };
    return DB.user;
  };
  DB.login = async function (token) {
    setToken(token.trim());
    try { await DB.verify(); await DB.load(); return DB.user; }
    catch (e) { setToken(''); DB.user = null; throw e; }
  };
  DB.logout = function () { setToken(''); DB.user = null; DB.fresh = false; };
  DB.hasToken = () => !!getToken();

  // ---------- escrita ----------
  DB.saveImoveis = async function (list, message) {
    await writeJson('data/imoveis.json', list, message);
    DB.imoveis = list;
  };
  DB.saveEquipe = async function (list, message) {
    await writeJson('data/equipe.json', list, message);
    DB.equipe = list;
  };
  DB.saveConfig = async function (cfg, message) {
    await writeJson('data/config.json', cfg, message);
    DB.config = cfg;
  };
  // envia uma foto (Blob JPEG) e devolve o caminho relativo publicado
  DB.uploadFoto = async function (blob, nome) {
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = ''; const CH = 0x8000;
    for (let i = 0; i < buf.length; i += CH) bin += String.fromCharCode.apply(null, buf.subarray(i, i + CH));
    const path = `data/fotos/${nome}`;
    await putFile(path, btoa(bin), `Foto ${nome}`);
    return path;
  };
  DB.deleteFile = async function (path, message) {
    const sha = await getSha(path); if (!sha) return;
    const r = repo();
    await gh(`/repos/${r.owner}/${r.name}/contents/${path}`, { method: 'DELETE', body: JSON.stringify({ message, sha, branch: r.branch }) });
  };
  // última publicação do GitHub Pages (para avisar quando entrou no ar)
  DB.pagesStatus = async function () {
    const r = repo();
    try { const j = await gh(`/repos/${r.owner}/${r.name}/pages/builds/latest`); return j.status; } catch { return null; }
  };

  // próximo código livre (VL-1001, VL-1002…)
  DB.nextId = function () {
    const n = DB.imoveis.map((i) => parseInt(String(i.id).replace(/\D/g, ''), 10) || 1000);
    return 'VL-' + (Math.max(1000, ...n) + 1);
  };

  window.DB = DB;
})();
