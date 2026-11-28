const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = fs.realpathSync(path.resolve(__dirname, '..'));
require('./check-source.js')(root);
const targets = {
    production: { directory: 'dist', config: 'tsconfig.build.json' },
    test: { directory: '.test-dist', config: 'tsconfig.test.json' }
};
const target = targets[process.argv[2] || 'production'];
if(!target) {
    throw new Error('Build target must be production or test');
}

// Refuse links so cleaning generated output cannot follow a junction or symlink.
const output = path.resolve(root, target.directory);
if(path.dirname(output) !== root || (fs.existsSync(output) && fs.lstatSync(output).isSymbolicLink())) {
    throw new Error(`Unsafe build output directory: ${output}`);
}
fs.rmSync(output, { recursive: true, force: true });

const args = [require.resolve('typescript/bin/tsc'), '-p', path.join(root, target.config)];
if(process.argv.includes('--watch')) {
    args.push('--watch', '--preserveWatchOutput');
}
const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit', windowsHide: true });
if(result.error) {
    throw result.error;
}
process.exitCode = result.status === null ? 1 : result.status;
