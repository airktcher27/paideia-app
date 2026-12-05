// Cliente para guardar el archivo cifrado en un Forgejo (o Gitea) propio, por ejemplo en un NAS o una Raspberry Pi.
// Tiene la misma forma que github.js ({ get, put, listVersions, compact }), así que sync.js no nota la diferencia.
// La API de archivos de Forgejo se parece mucho a la de GitHub: GET y PUT sobre /contents/{ruta}, y POST para crear.
// Estado: escrito siguiendo la documentación de la API; falta probarlo contra un servidor real.
import { SyncError } from './errors.js';
import { utf8ToB64, b64ToUtf8 } from './crypto.js';

export function createForgejo({ servidor, owner, repo, branch = 'main', path = 'datos.enc.json', token, fetchFn }) {
  const f = fetchFn || ((...a) => fetch(...a));
  const raiz = `${String(servidor || '').replace(/\/+$/, '')}/api/v1`;
  const repoApi = `${raiz}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const ruta = path.split('/').map(encodeURIComponent).join('/');
  const base = `${repoApi}/contents/${ruta}`;
  const headers = { Authorization: `token ${token}`, Accept: 'application/json' };

  async function ensureOk(res) {
    if (res.ok) return;
    if (res.status === 401) throw new SyncError('BAD_TOKEN', 'Token inválido o vencido.');
    if (res.status === 403) throw new SyncError('FORBIDDEN', 'El servidor rechazó la petición (permisos del token).');
    throw new SyncError('HTTP', `Error del servidor (${res.status}).`);
  }

  return {
    async get(ref = branch) {
      const res = await f(`${base}?ref=${encodeURIComponent(ref)}&_=${Date.now()}`, { headers, cache: 'no-store' });
      if (res.status === 404) {
        const r = await f(repoApi, { headers, cache: 'no-store' });
        if (r.status === 404) throw new SyncError('REPO_NOT_FOUND', 'No encuentro el repositorio en tu servidor.');
        await ensureOk(r);
        return null;
      }
      await ensureOk(res);
      const j = await res.json();
      let text;
      if (j.content) text = b64ToUtf8(j.content.replace(/\n/g, ''));
      else {
        const raw = await f(`${repoApi}/raw/${ruta}?ref=${encodeURIComponent(ref)}`, { headers, cache: 'no-store' });
        await ensureOk(raw);
        text = await raw.text();
      }
      return { sha: j.sha, text };
    },

    async put(text, sha, message) {
      const body = { message, content: utf8ToB64(text), branch };
      if (sha) body.sha = sha;
      const res = await f(base, {
        method: sha ? 'PUT' : 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.status === 409 || res.status === 422) {
        let msg = '';
        try { msg = (await res.json()).message || ''; } catch {}
        if (res.status === 409 || /sha|match|exist/i.test(msg)) throw new SyncError('CONFLICT', 'Conflicto de versión.');
        throw new SyncError('HTTP', `El servidor no aceptó el archivo: ${msg || res.status}.`);
      }
      await ensureOk(res);
    },

    async listVersions(page = 1, perPage = 50) {
      const q = new URLSearchParams({ path, sha: branch, limit: String(perPage), page: String(page) });
      const res = await f(`${repoApi}/commits?${q}`, { headers, cache: 'no-store' });
      if (res.status === 409) return [];
      await ensureOk(res);
      return (await res.json()).map((c) => ({ sha: c.sha, date: c.commit?.committer?.date || c.created, message: c.commit?.message || '' }));
    },

    // En un servidor propio el espacio no es problema: no se limpia el historial.
    async compact() {
      return { changed: false, before: 0, after: 0 };
    },
  };
}
