// Builds the package, uploads it to a server that runs Docker and restarts the container.
// The contact form's messages (data/) and .env on the server are left alone.
//
//   npm run ship root@your-server                    folder on the server: /opt/portfolio
//   npm run ship root@your-server /srv/portfolio
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'deploy', 'site');
const [server, dir = '/opt/portfolio'] = process.argv.slice(2);

// Both values end up inside commands run on the server, so only plain names are accepted.
const plainFolder = /^(\/[\w.-]+){2,}$/.test(dir) && !dir.split('/').some((part) => part === '.' || part === '..');
if (!server || !/^[\w.-]+@[\w.:-]+$/.test(server) || !plainFolder) {
  console.error('Usage: npm run ship user@server [folder]');
  console.error('  for example: npm run ship root@203.0.113.10 /opt/portfolio');
  process.exit(1);
}

function run(command, args) {
  const options = { cwd: root, stdio: 'inherit' };
  const done = args ? spawnSync(command, args, options) : spawnSync(command, { ...options, shell: true });
  if (done.status !== 0) process.exit(done.status ?? 1);
}
const onServer = (command) => run('ssh', [server, command]);
const finished = (child, name) =>
  new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${name} ended with code ${code}`))));
  });

run('npm run pack');

// The container runs as user 1000 and writes only to data/. Old build files go, so stale
// assets do not pile up.
onServer(
  `mkdir -p ${dir}/data && chown 1000:1000 ${dir}/data && chmod 700 ${dir}/data && rm -rf ${dir}/dist ${dir}/server`,
);

// The package travels as one tar stream. Owners and modes are set on the server's side.
const tarBin =
  process.platform === 'win32' ? path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar';
const tar = spawn(tarBin, ['-C', site, '-czf', '-', '.'], { stdio: ['ignore', 'pipe', 'inherit'] });
const unpack = spawn('ssh', [server, `tar --no-same-owner --no-same-permissions -xzf - -C ${dir}`], {
  stdio: ['pipe', 'inherit', 'inherit'],
});
tar.stdout.pipe(unpack.stdin);
try {
  await Promise.all([finished(tar, 'tar'), finished(unpack, 'upload')]);
} catch (error) {
  console.error(`Upload failed: ${error.message}`);
  process.exit(1);
}

// A fresh container every time, so what runs is always what was just uploaded. Then the
// site's own superseded images are removed; images of other applications are not touched.
onServer(
  `cd ${dir} && docker compose up -d --build --force-recreate 2>&1 | tail -n 6 && sleep 6 && docker compose ps` +
    ' && docker image prune -f --filter label=uz.khidirbek.portfolio > /dev/null',
);
