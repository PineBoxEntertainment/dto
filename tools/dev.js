const path = require('path');
const { spawn, spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const entryPoints = { lobby: 'dist/index.js', game: 'dist/server/gamenode/index.js' };
const entry = entryPoints[process.argv[2] || 'lobby'];
if(!entry) {
    throw new Error('Development server must be lobby or game');
}
const built = spawnSync(process.execPath, [path.join(__dirname, 'build.js'), 'production'], {
    cwd: root, stdio: 'inherit', windowsHide: true
});
if(built.error) {
    throw built.error;
}
if(built.status !== 0) {
    process.exit(built.status || 1);
}

const children = [
    spawn(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.build.json', '--watch', '--preserveWatchOutput'], {
        cwd: root, stdio: 'inherit', windowsHide: true
    }),
    spawn(process.execPath, ['--watch', '--enable-source-maps', entry], {
        cwd: root, stdio: 'inherit', windowsHide: true
    })
];
let stopping = false;
function stop(code) {
    if(stopping) {
        return;
    }
    stopping = true;
    process.exitCode = code;
    children.forEach(child => {
        // Node's watch process owns a server child. Windows kill() does not
        // terminate that descendant, so stop only this launcher's process tree.
        if(process.platform === 'win32' && Number.isInteger(child.pid)) {
            spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
                stdio: 'ignore', windowsHide: true
            });
        } else {
            child.kill();
        }
    });
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
children.forEach(child => {
    child.on('error', error => {
        process.stderr.write(`${error.message}\n`);
        stop(1);
    });
    child.on('exit', code => stop(code || 0));
});
