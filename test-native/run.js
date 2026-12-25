// Builds and packs adax-react, installs the React Native tooling of this folder,
// unpacks the packed package into it, then runs the tests, the type check and
// the Metro bundles. The repository root needs `npm ci` first.
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const here = __dirname;
const root = path.dirname(here);
const run = (command, cwd) => {
  console.log(`\n> ${command}`);
  execSync(command, { cwd, stdio: 'inherit' });
};

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'adax-react-'));
try {
  run('npm run build', root);
  run(`npm pack --pack-destination "${temp}"`, root);
  run('npm ci', here);
  const [tarball] = fs.readdirSync(temp);
  const target = path.join(here, 'node_modules', 'adax-react');
  fs.mkdirSync(target);
  // Unpacked rather than installed, to leave package.json and the lockfile alone.
  // The package has no dependencies of its own, only peers.
  run(`tar -xzf "${path.join(temp, tarball)}" -C "${target}" --strip-components=1`, here);
  run('npm test', here);
  run('npm run typecheck', here);
  run('npm run bundle', here);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
