import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, relative, isAbsolute, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from './lib/api.mjs';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.yaml': 'text/yaml; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.webmanifest':'application/manifest+json',
  '.txt':'text/plain; charset=utf-8',
  '.xml':'application/xml; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
};
const pages = new Set(['/', '/explorar', '/contribuir', '/docs', '/privacidade', '/termos', '/conta', '/erros', '/maratona']);
const port = Number(process.env.PORT || 3000);

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (/^\/(?:api\/)?v1(?:\/|$)|^\/admin-api\//.test(pathname)) {
    return handle(req, res);
  }
  const name = (pages.has(pathname)||/^\/p\/[0-9a-f-]{36}$/i.test(pathname)||/^\/u\/[a-z0-9_]{3,24}$/i.test(pathname)) ? 'index.html' : pathname === '/admin' ? 'admin.html' : pathname.slice(1);
  const file = resolve(root, name);
  const rel = relative(root, file);
  if (!rel || rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) {
    res.statusCode = 403;
    return res.end('Acesso negado');
  }
  try {
    const data = await readFile(file);
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(data);
  } catch {
    res.statusCode = 404;
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end(await readFile(resolve(root,'404.html')).catch(()=>Buffer.from('Página não encontrada')));
  }
});
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`A porta ${port} já está em uso. Pare o servidor anterior ou configure outra porta em .env.local.`);
    process.exitCode = 1;
  } else {
    console.error(error);
    process.exitCode = 1;
  }
});
server.listen(port, '127.0.0.1', () => console.log(`Apiada em http://localhost:${port}`));
