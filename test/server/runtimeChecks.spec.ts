import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path = require('node:path');
import paths = require('../../server/paths.js');

interface RuntimeApp {
    name: string;
    script: string;
    cwd: string;
    interpreter: string;
}
// PM2 and the build checks load these JS exports directly in Node. Keep their
// test boundary explicit rather than compiling/copying tooling as application code.
const rootRequire = createRequire(paths.resolve('package.json'));
const ecosystem: { apps: RuntimeApp[] } = rootRequire('./ecosystem.config.cjs');
const { verifyProcesses }: { verifyProcesses(processes: unknown, apps: RuntimeApp[]): string[] } = rootRequire('./tools/verify-pm2.js');
const { checkRelease }: { checkRelease(root: string): void } = rootRequire('./tools/check-release.js');

describe('Compiled deployment checks', () => {
    it('verifies both named process paths, roots, interpreters, source maps and status', () => {
        const apps = ecosystem.apps.map((app, index) => ({ ...app, name: index ? 'game' : 'lobby',
            script: path.resolve('dist', index ? 'game.js' : 'lobby.js'), cwd: process.cwd(), interpreter: process.execPath }));
        const processes = apps.map(app => ({ name: app.name, pm2_env: { status: 'online', pm_exec_path: app.script,
            pm_cwd: app.cwd, exec_interpreter: app.interpreter, node_args: ['--enable-source-maps'] } }));
        expect(verifyProcesses(processes, apps)).toEqual(['lobby', 'game']);
        expect(() => verifyProcesses([processes[0]], apps)).toThrow();
        expect(() => verifyProcesses([...processes, processes[0]], apps)).toThrow();
        for(const field of ['status', 'pm_exec_path', 'pm_cwd', 'exec_interpreter', 'node_args'] as const) {
            const invalid = processes.map(item => ({ ...item, pm2_env: { ...item.pm2_env, [field]: field === 'node_args' ? [] : 'wrong' } }));
            expect(() => verifyProcesses(invalid, apps)).toThrow();
        }
    });
    it('rejects an unmatched client/server artifact before process startup', () => {
        const root = mkdtempSync(path.join(tmpdir(), 'townsquare-runtime-check-'));
        try {
            mkdirSync(path.join(root, 'dist')); mkdirSync(path.join(root, 'public'));
            const metadata = { releaseDate: '2023-11-28', build: '1.1.8' };
            for(const filename of ['version.json', 'dist/version.json', 'public/server-version.json']) {
                writeFileSync(path.join(root, filename), JSON.stringify(metadata));
            }
            writeFileSync(path.join(root, 'public/index.html'), '<html></html>');
            expect(() => checkRelease(root)).not.toThrow();
            writeFileSync(path.join(root, 'public/server-version.json'), JSON.stringify({ ...metadata, build: 'old' }));
            expect(() => checkRelease(root)).toThrow();
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });
});
