import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { handleNodeSceneRequest } from './scene-api.mjs';

try {
  process.loadEnvFile(fileURLToPath(new URL('../.env.local', import.meta.url)));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

export function createApiServer() {
  return http.createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path === '/api/import-scenes') {
      await handleNodeSceneRequest(request, response);
      return;
    }
    response.writeHead(path === '/api/health' ? 200 : 404, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    });
    response.end(JSON.stringify(path === '/api/health' ? { status: 'ok' } : { error: 'API route not found.' }));
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const port = Number(process.env.PORT || 5175);
  createApiServer().listen(port, '127.0.0.1', () => console.log(`First Call API: http://localhost:${port}`));
}
