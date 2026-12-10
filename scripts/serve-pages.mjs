import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const root = resolve('dist');
const basePath = process.env.CAMPUS_FIX_WEB_BASE_PATH ?? '';
const contentTypes = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.svg': 'image/svg+xml',
    '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.webp': 'image/webp', '.wasm': 'application/wasm',
};

createServer(async (request, response) => {
    try {
        const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
        if (path === basePath && basePath) {
            response.writeHead(308, { Location: `${basePath}/` }).end();
            return;
        }
        if (!path.startsWith(`${basePath}/`)) {
            response.writeHead(404).end();
            return;
        }
        const file = resolve(root, `.${path.slice(basePath.length)}`);
        if (file !== root && !file.startsWith(`${root}${sep}`)) {
            response.writeHead(404).end();
            return;
        }
        const target = file === root ? resolve(root, 'index.html') : file;
        const exists = (await stat(target).catch(() => null))?.isFile();
        const output = exists ? target : resolve(root, '404.html');
        const type = contentTypes[extname(output)] ?? 'application/octet-stream';
        response.writeHead(exists ? 200 : 404, { 'Content-Type': type });
        if (request.method === 'HEAD') response.end();
        else createReadStream(output).on('error', () => response.destroy()).pipe(response);
    } catch {
        response.writeHead(400).end();
    }
}).listen(4173, '127.0.0.1');
