// Static test copy of the site, fed by the sessions API:
//   NEXT_PUBLIC_SESSIONS_API_URL=https://... NEXT_PUBLIC_BASE_PATH=/pasta \
//   FICHAS=/caminho/fichas.json node scripts/build-copia.mjs /pasta/de/saida
// Builds in a temporary folder: what needs a server (sharing cards, CMS,
// news, sitemap) is left out there, and the repository isn't touched.
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const out = process.argv[2] && resolve(process.argv[2]);
if (!out || !process.env.NEXT_PUBLIC_SESSIONS_API_URL || !process.env.FICHAS)
  throw new Error('Informe a saída, NEXT_PUBLIC_SESSIONS_API_URL e FICHAS.');

const work = mkdtempSync(join(tmpdir(), 'copia-'));
try {
  for (const item of [
    'src',
    'public',
    'package.json',
    'next.config.ts',
    'postcss.config.mjs',
    'tsconfig.json',
  ])
    cpSync(join(root, item), join(work, item), { recursive: true });
  symlinkSync(join(root, 'node_modules'), join(work, 'node_modules'));
  for (const route of [
    'og',
    'admin',
    'noticia',
    'sitemap.ts',
    'robots.ts',
    'manifest.ts',
    'distribuidora/[slug]/noticia',
  ])
    rmSync(join(work, 'src/app', route), { recursive: true });
  execFileSync(
    'node',
    ['node_modules/next/dist/bin/next', 'build', '--webpack'],
    {
      cwd: work,
      stdio: 'inherit',
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
    }
  );
  rmSync(out, { recursive: true, force: true });
  cpSync(join(work, 'out'), out, { recursive: true });
  cpSync(process.env.FICHAS, join(out, 'fichas.json'));
} finally {
  rmSync(work, { recursive: true, force: true });
}
