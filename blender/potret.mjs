// Terima gambar kanvas dari browser lalu simpan. node blender/potret.mjs <folder>
import http from 'node:http';
import { writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', 'http://localhost:5199');
  r.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (q.method !== 'POST') return r.end();
  const b = [];
  q.on('data', (d) => b.push(d)).on('end', () => { writeFileSync(join(process.argv[2], basename(q.url)), Buffer.concat(b)); r.end('ok'); });
}).listen(5198, '127.0.0.1');
