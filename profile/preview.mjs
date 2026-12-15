import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = await fs.readFile(path.join(root, 'preview.html'));
const server = http.createServer(async (req,res)=>{
  const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if (pathname === '/') { res.writeHead(200,{'content-type':'text/html; charset=utf-8'}); return res.end(html); }
  const file = path.resolve(root, '.'+pathname);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end('Forbidden'); }
  try { const body=await fs.readFile(file); const type=file.endsWith('.svg')?'image/svg+xml':file.endsWith('.webp')?'image/webp':'application/octet-stream';res.writeHead(200,{'content-type':type});res.end(body); }
  catch { res.writeHead(404);res.end('Not found'); }
});
server.listen(4173,'0.0.0.0',()=>console.log('Preview running at http://localhost:4173'));
