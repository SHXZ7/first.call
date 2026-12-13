import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { handleNodeSceneRequest } from './backend/src/scene-api.mjs';

try { process.loadEnvFile(fileURLToPath(new URL('./backend/.env.local', import.meta.url))); } catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const port = Number(process.env.PORT || 5174);
const file = new URL('./frontend/preview.html', import.meta.url);
http.createServer(async (request, response) => {
  if (new URL(request.url, 'http://localhost').pathname === '/api/import-scenes') {
    await handleNodeSceneRequest(request, response);
    return;
  }
  try {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.end(await readFile(file));
  } catch {
    response.writeHead(500);
    response.end('Preview is unavailable. See README.md for the source development setup.');
  }
}).listen(port, '0.0.0.0', () => console.log(`First Call preview: http://localhost:${port}`));
