/* eslint no-console: 0 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
for(const entry of ['index.js', 'version.js', 'server/index.js', 'server/gamenode/index.js']) {
    assert(fs.existsSync(path.join(dist, entry)), `Missing compiled entry: ${entry}`);
    assert(fs.existsSync(path.join(dist, entry + '.map')), `Missing source map: ${entry}`);
}
assert(!fs.existsSync(path.join(dist, 'test')), 'Production output must not contain tests');
assert(!fs.existsSync(path.join(dist, 'features')), 'Production output must not contain Cucumber support code');

function verifyTypedCards(directory) {
    for(const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const filename = path.join(directory, entry.name);
        if(entry.isDirectory()) {
            verifyTypedCards(filename);
        } else {
            assert(!entry.name.endsWith('.js'), `Production card sources must be TypeScript: ${filename}`);
        }
    }
}
verifyTypedCards(path.join(root, 'server/game/cards'));

function registrySummary(cards) {
    return Object.fromEntries(Object.entries(cards).map(([code, card]) => [code, card.name]));
}
// Mixed source modules use CommonJS TypeScript exports and cannot be required
// directly. Keep the pre-conversion registry as a reviewable compatibility fixture.
const source = require('../test/fixtures/card-registry.json');
const compiled = registrySummary(require('../dist/server/game/cards'));
assert.deepStrictEqual(compiled, source, 'Compiled card codes/constructors must match the migration baseline');

// An unrelated launch directory must still find root assets and configuration.
const env = Object.assign({}, process.env);
delete env.TOWNSQUARE_ROOT;
delete env.NODE_CONFIG_DIR;
const result = execFileSync(process.execPath, ['-e', `
    const paths = require(${JSON.stringify(path.join(dist, 'server/paths.js'))});
    const config = require(${JSON.stringify(path.join(dist, 'server/config.js'))});
    process.stdout.write(JSON.stringify({ root: paths.root, configDir: process.env.NODE_CONFIG_DIR, hasDbPath: config.has('dbPath') }));
`], {
    cwd: path.dirname(root),
    env,
    encoding: 'utf8', windowsHide: true
});
const startup = JSON.parse(result);
assert.strictEqual(startup.root, root);
assert.strictEqual(startup.configDir, path.join(root, 'config'));
assert(startup.hasDbPath, 'Compiled startup must load application configuration');

// Prove that allowJs permits a gradual migration without disabling strict TS
// checking: a JS consumer can load emitted TS, but implicit-any TS is rejected.
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'townsquare-build-fixture-'));
if(path.dirname(path.resolve(fixture)) !== path.resolve(os.tmpdir()) || !path.basename(fixture).startsWith('townsquare-build-fixture-')) {
    throw new Error('Invalid build fixture directory');
}
try {
    fs.writeFileSync(path.join(fixture, 'value.ts'), 'export const value: number = 42;\nexport function fail(): never { throw new Error(\'source-map fixture\'); }');
    fs.writeFileSync(path.join(fixture, 'consumer.js'), 'module.exports = require(\'./value.js\').value;');
    fs.writeFileSync(path.join(fixture, 'tsconfig.json'), JSON.stringify({
        extends: path.join(root, 'tsconfig.build.json'),
        compilerOptions: { rootDir: fixture, outDir: path.join(fixture, 'out'), types: [] },
        include: ['value.ts', 'consumer.js'], exclude: []
    }));
    const args = [require.resolve('typescript/bin/tsc'), '-p', path.join(fixture, 'tsconfig.json')];
    execFileSync(process.execPath, args, { stdio: 'pipe', windowsHide: true });
    assert.strictEqual(require(path.join(fixture, 'out/consumer.js')), 42);
    const mappedError = spawnSync(process.execPath, ['--enable-source-maps', '-e', `require(${JSON.stringify(path.join(fixture, 'out/value.js'))}).fail()`], {
        encoding: 'utf8', windowsHide: true
    });
    assert.notStrictEqual(mappedError.status, 0);
    assert(mappedError.stderr.includes(path.join(fixture, 'value.ts') + ':2:'), 'Stack traces must point to the original TypeScript line');
    fs.writeFileSync(path.join(fixture, 'value.ts'), 'export function value(parameter) { return parameter; }');
    const rejected = spawnSync(process.execPath, args, { encoding: 'utf8', windowsHide: true });
    assert.notStrictEqual(rejected.status, 0, 'Untyped TypeScript must fail strict checking');
    assert(rejected.stdout.includes('TS7006'), 'Expected an implicit-any diagnostic');
} finally {
    fs.rmSync(fixture, { recursive: true, force: true });
}
console.log(`Build verified: CommonJS entries, source maps, root paths, and ${Object.keys(compiled).length} card codes`);
