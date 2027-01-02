import { execSync } from 'node:child_process';

const bump = process.argv[2] || 'patch';

function run(cmd) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

const dirty = execSync('git status --porcelain', { encoding: 'utf8' }).trim();
if (dirty) {
  console.error(
    'Working tree has uncommitted changes. Please commit your changes before running `npm run release`.'
  );
  process.exit(1);
}

run('npm run typecheck');
run('npm test');
run(`npm version ${bump} -m "chore(release): v%s"`);
run('git push origin main --follow-tags');

console.log(
  '\nRelease tag pushed! GitHub Actions is now building BOTH:\n' +
    '  - Windows Setup .exe + latest.yml auto-update manifest\n' +
    '  - Signed Android .apk (full-parity mobile edition)\n' +
    'Track build progress at:\nhttps://github.com/MareTNight/Chinese-Speaking-Ai-Tutor/actions'
);
