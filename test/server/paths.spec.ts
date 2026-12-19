import fs = require('node:fs');
import os = require('node:os');
import path = require('node:path');
import {execFileSync} from 'node:child_process';
import paths = require('../../server/paths.js');

describe('Application root and configuration', () => {
    let directory: string;
    let env: NodeJS.ProcessEnv;

    function readRoot() {
        const result: unknown = JSON.parse(execFileSync(process.execPath, ['-e', `
            const paths = require(${JSON.stringify(require.resolve('../../server/paths.js'))});
            const config = require(${JSON.stringify(require.resolve('../../server/config.js'))});
            process.stdout.write(JSON.stringify({root: paths.root, public: paths.resolve('public'), configDir: process.env.NODE_CONFIG_DIR, marker: config.marker}));
        `], {cwd: os.tmpdir(), env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true}));
        if(typeof result !== 'object' || result === null ||
            !('root' in result) || typeof result.root !== 'string' ||
            !('public' in result) || typeof result.public !== 'string' ||
            !('configDir' in result) || typeof result.configDir !== 'string') {
            throw new Error('Invalid root/configuration subprocess result');
        }
        return {root: result.root, public: result.public, configDir: result.configDir,
            marker: 'marker' in result ? result.marker : undefined};
    }

    beforeEach(() => {
        directory = fs.mkdtempSync(path.join(os.tmpdir(), 'townsquare-root-fixture-'));
        fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({name: 'townsquare'}));
        fs.mkdirSync(path.join(directory, 'config'));
        fs.writeFileSync(path.join(directory, 'config/default.json'), JSON.stringify({marker: 'fixture'}));
        env = {...process.env};
        delete env.TOWNSQUARE_ROOT;
        delete env.NODE_CONFIG_DIR;
        delete env.NODE_CONFIG;
    });

    afterEach(() => {
        const resolved = path.resolve(directory);
        if(path.dirname(resolved) !== path.resolve(os.tmpdir()) || !path.basename(resolved).startsWith('townsquare-root-fixture-')) {
            throw new Error('Invalid test fixture directory');
        }
        fs.rmSync(resolved, {recursive: true, force: true});
    });

    it('finds root assets and configuration from an unrelated working directory', () => {
        const result = readRoot();
        expect(result.root).toBe(paths.root);
        expect(result.public).toBe(path.join(paths.root, 'public'));
        expect(result.configDir).toBe(path.join(paths.root, 'config'));
    });

    it('uses an explicitly configured application root', () => {
        env.TOWNSQUARE_ROOT = directory;
        const result = readRoot();
        expect(result.public).toBe(path.join(directory, 'public'));
        expect(result.marker).toBe('fixture');
    });

    it('preserves an explicit node-config directory override', () => {
        env.NODE_CONFIG_DIR = path.join(directory, 'config');
        const result = readRoot();
        expect(result.root).toBe(paths.root);
        expect(result.marker).toBe('fixture');
    });

    it('rejects an application root without its manifest', () => {
        env.TOWNSQUARE_ROOT = path.join(directory, 'config');
        expect(readRoot).toThrow();
    });

    it('rejects a root with an unrelated manifest', () => {
        fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({name: 'another-app'}));
        env.TOWNSQUARE_ROOT = directory;
        expect(readRoot).toThrow();
    });
});
