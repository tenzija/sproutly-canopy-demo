import { cp, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('./', import.meta.url);
const output = new URL('.vercel/output/', root);
const staticRoot = new URL('static/', output);
const files = ['index.html', 'style.css', 'motion.css', 'responsive.css', 'motion.js', 'demo.js', 'assets'];

await mkdir(staticRoot, { recursive: true });
await Promise.all(files.map(file => cp(new URL(file, root), new URL(file, staticRoot), { recursive: true })));
const config = { version: 3, routes: [{ src: '^/$', dest: '/index.html' }] };
await writeFile(new URL('config.json', output), JSON.stringify(config, null, 2) + '\n');
console.log('Prepared static Vercel output at ' + fileURLToPath(output));
