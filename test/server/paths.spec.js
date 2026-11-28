const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const paths = require('../../server/paths');

describe('Application root and configuration', function() {
    beforeEach(function() {
        this.directory = fs.mkdtempSync(path.join(os.tmpdir(), 'townsquare-root-fixture-'));
        fs.writeFileSync(path.join(this.directory, 'package.json'), JSON.stringify({ name: 'townsquare' }));
        fs.mkdirSync(path.join(this.directory, 'config'));
        fs.writeFileSync(path.join(this.directory, 'config/default.json'), JSON.stringify({ marker: 'fixture' }));
        this.env = Object.assign({}, process.env);
        delete this.env.TOWNSQUARE_ROOT;
        delete this.env.NODE_CONFIG_DIR;
        delete this.env.NODE_CONFIG;
        this.readRoot = () => JSON.parse(execFileSync(process.execPath, ['-e', `
            const paths = require(${JSON.stringify(require.resolve('../../server/paths'))});
            const config = require(${JSON.stringify(require.resolve('../../server/config'))});
            process.stdout.write(JSON.stringify({ root: paths.root, public: paths.resolve('public'), configDir: process.env.NODE_CONFIG_DIR, marker: config.marker }));
        `], { cwd: os.tmpdir(), env: this.env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }));
    });

    afterEach(function() {
        const resolved = path.resolve(this.directory);
        if(path.dirname(resolved) !== path.resolve(os.tmpdir()) || !path.basename(resolved).startsWith('townsquare-root-fixture-')) {
            throw new Error('Invalid test fixture directory');
        }
        fs.rmSync(resolved, { recursive: true, force: true });
    });

    it('finds root assets and configuration from an unrelated working directory', function() {
        const result = this.readRoot();
        expect(result.root).toBe(paths.root);
        expect(result.public).toBe(path.join(paths.root, 'public'));
        expect(result.configDir).toBe(path.join(paths.root, 'config'));
    });

    it('uses an explicitly configured application root', function() {
        this.env.TOWNSQUARE_ROOT = this.directory;
        const result = this.readRoot();
        expect(result.public).toBe(path.join(this.directory, 'public'));
        expect(result.marker).toBe('fixture');
    });

    it('preserves an explicit node-config directory override', function() {
        this.env.NODE_CONFIG_DIR = path.join(this.directory, 'config');
        const result = this.readRoot();
        expect(result.root).toBe(paths.root);
        expect(result.marker).toBe('fixture');
    });

    it('rejects an application root without its manifest', function() {
        this.env.TOWNSQUARE_ROOT = path.join(this.directory, 'config');
        expect(this.readRoot).toThrow();
    });
});
