// Convierte la carpeta client/ (React) en public/bundle.js y public/bundle.css
import 'dotenv/config';
import { build } from 'esbuild';
import offlineAuth from './offline-auth.js';

// La clave pública se incluye en el cliente para validar los permisos offline sin exponer el secreto.
const offlinePublicKey = process.env.TOKEN_SECRET
  ? offlineAuth.obtenerClavePublicaOffline(process.env.TOKEN_SECRET)
  : 'tiburonmorado12345678';
if (!offlinePublicKey) console.warn('Aviso: TOKEN_SECRET no está definido en build; el acceso offline quedará desactivado en este bundle.');

import { rmSync } from 'node:fs';
rmSync('public/chunks', { recursive: true, force: true });   // quita partes viejas

await build({
  entryPoints: ['client/src/main.jsx'],
  bundle: true,
  minify: true,
  outdir: 'public',
  entryNames: 'bundle',
  chunkNames: 'chunks/[name]-[hash]',
  format: 'esm',
  splitting: true,
  loader: { '.js': 'jsx', '.jsx': 'jsx' },
  jsx: 'automatic',
  external: ['/fonts/*', '/img/*'],
  target: ['es2020'],
  define: { 'process.env.NODE_ENV': '"production"', 'process.env.OFFLINE_PUBLIC_KEY': JSON.stringify(offlinePublicKey) },
  logLevel: 'info'
});
console.log('Listo: public/bundle.js, public/bundle.css y public/chunks/');
