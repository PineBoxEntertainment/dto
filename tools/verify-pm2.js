/* eslint no-console: 0 */
const assert = require('assert');
const path = require('path');
const { execFileSync } = require('child_process');
const ecosystem = require('../ecosystem.config.cjs');

function verifyProcesses(processes, apps = ecosystem.apps) {
    assert(Array.isArray(processes), 'Invalid PM2 process listing');
    for(const app of apps) {
        const matching = processes.filter(process => process.name === app.name);
        assert.strictEqual(matching.length, 1, 'Expected exactly one configured process: ' + app.name);
        const state = matching[0].pm2_env;
        assert(state && state.status === 'online', 'Process is not online: ' + app.name);
        assert.strictEqual(path.resolve(state.pm_exec_path), path.resolve(app.script), 'Incorrect compiled entry: ' + app.name);
        assert.strictEqual(path.resolve(state.pm_cwd), path.resolve(app.cwd), 'Incorrect application root: ' + app.name);
        assert.strictEqual(path.resolve(state.exec_interpreter), path.resolve(app.interpreter), 'Incorrect Node interpreter: ' + app.name);
        const args = Array.isArray(state.node_args) ? state.node_args : [state.node_args];
        assert(args.includes('--enable-source-maps'), 'Missing source maps: ' + app.name);
    }
    return apps.map(app => app.name);
}
if(require.main === module) {
    const processes = JSON.parse(execFileSync('pm2', ['jlist'], { encoding: 'utf8', windowsHide: true }));
    console.info('Verified compiled PM2 processes: ' + verifyProcesses(processes).join(', '));
}

module.exports = { verifyProcesses };
