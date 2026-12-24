// Makes the package that goes to the server: the built site, the server code and a
// package.json with nothing but what the server needs at run time.
//
//   npm run pack   ->   deploy/site/   and   deploy/khidirbek-uz.zip
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'deploy');
const site = path.join(out, 'site');
const zip = path.join(out, 'khidirbek-uz.zip');

if (!existsSync(path.join(root, 'dist', 'index.html'))) {
  console.error('dist/ is missing: run "npm run build" first.');
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(site, { recursive: true });
for (const dir of ['dist', 'server']) cpSync(path.join(root, dir), path.join(site, dir), { recursive: true });
for (const file of ['app.cjs', '.env.example']) cpSync(path.join(root, file), path.join(site, file));
// For a server that runs Docker: the package is its own build context.
for (const file of ['Dockerfile', 'docker-compose.yml', '.dockerignore']) {
  cpSync(path.join(root, 'docker', file), path.join(site, file));
}

// The server imports a couple of packages; everything else in package.json builds the site
// and has no business on the server. Find them in the code, so the list cannot go stale.
const runtime = new Set();
for (const file of readdirSync(path.join(root, 'server'))) {
  if (!file.endsWith('.js')) continue;
  const code = readFileSync(path.join(root, 'server', file), 'utf8');
  for (const [, name] of code.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    if (name.startsWith('.') || name.startsWith('node:')) continue;
    runtime.add(name.startsWith('@') ? name.split('/').slice(0, 2).join('/') : name.split('/')[0]);
  }
}
const installed = (name) =>
  JSON.parse(readFileSync(path.join(root, 'node_modules', name, 'package.json'), 'utf8')).version;

const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
writeFileSync(
  path.join(site, 'package.json'),
  `${JSON.stringify(
    {
      name: pkg.name,
      private: true,
      version: pkg.version,
      type: 'module',
      main: 'app.cjs',
      engines: pkg.engines,
      scripts: { start: 'node server/index.js' },
      dependencies: Object.fromEntries([...runtime].sort().map((name) => [name, installed(name)])),
    },
    null,
    2,
  )}\n`,
);

// A lock file for exactly those packages, cut down from the project's own: the server installs
// the versions that were tested here, each checked against its hash.
cpSync(path.join(root, 'package-lock.json'), path.join(site, 'package-lock.json'));
const lock = 'npm install --package-lock-only --ignore-scripts --no-audit --no-fund';
const locked = [`${lock} --offline`, lock].some(
  (cmd) => spawnSync(cmd, { cwd: site, shell: true, stdio: 'ignore' }).status === 0,
);
if (!locked) {
  console.error('Could not write package-lock.json for the package.');
  process.exit(1);
}

// One archive to upload. Windows and macOS ship a tar that writes zip files; elsewhere use zip.
const entries = readdirSync(site);
const attempts =
  process.platform === 'win32'
    ? [[path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe'), ['-a', '-cf', zip, '-C', site, ...entries]]]
    : [
        ['zip', ['-qr', zip, ...entries], { cwd: site }],
        ['bsdtar', ['-a', '-cf', zip, '-C', site, ...entries]],
      ];
const zipped = attempts.some(([cmd, args, opts]) => spawnSync(cmd, args, { stdio: 'ignore', ...opts }).status === 0);

const size = (dir) =>
  readdirSync(dir, { withFileTypes: true }).reduce(
    (sum, e) => sum + (e.isDirectory() ? size(path.join(dir, e.name)) : statSync(path.join(dir, e.name)).size),
    0,
  );
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

console.log(`deploy/site            ${mb(size(site))}  (${[...runtime].sort().join(', ')} to install on the server)`);
if (zipped) console.log(`deploy/khidirbek-uz.zip  ${mb(statSync(zip).size)}  <- upload this one`);
else console.log('No zip tool found: zip the contents of deploy/site yourself and upload that.');
