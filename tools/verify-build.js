/* eslint no-console: 0 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, spawnSync } = require('child_process');
const { builtinModules } = require('module');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const checkSource = require('./check-source.js');
checkSource(root);
const dist = path.join(root, 'dist');
for(const entry of ['index.js', 'version.js', 'server/index.js', 'server/gamenode/index.js']) {
    assert(fs.existsSync(path.join(dist, entry)), `Missing compiled entry: ${entry}`);
    assert(fs.existsSync(path.join(dist, entry + '.map')), `Missing source map: ${entry}`);
}
assert(!fs.existsSync(path.join(dist, 'test')), 'Production output must not contain tests');
assert(!fs.existsSync(path.join(dist, 'features')), 'Production output must not contain Cucumber support code');

// A development install can hide runtime imports supplied only by dev packages.
// Require every external package used by emitted application code to be direct
// production metadata so npm ci --omit=dev has the same application surface.
const dependencies = require('../package.json').dependencies;
function verifyRuntimeImports(directory) {
    for(const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const filename = path.join(directory, entry.name);
        if(entry.isDirectory()) {
            verifyRuntimeImports(filename);
        } else if(entry.name.endsWith('.js')) {
            const source = ts.createSourceFile(filename, fs.readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
            function visit(node) {
                if(ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'require' &&
                    node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0])) {
                    const name = node.arguments[0].text;
                    if(!name.startsWith('.') && !name.startsWith('node:') && !builtinModules.includes(name)) {
                        const packageName = name.split('/').slice(0, name.startsWith('@') ? 2 : 1).join('/');
                        assert(Object.hasOwn(dependencies, packageName), `Undeclared runtime dependency '${packageName}' in ${filename}`);
                    }
                }
                ts.forEachChild(node, visit);
            }
            visit(source);
        }
    }
}
verifyRuntimeImports(dist);

function registrySummary(cards) {
    return Object.fromEntries(Object.entries(cards).map(([code, card]) => [code, card.name]));
}
// Source modules use CommonJS TypeScript exports and cannot be required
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

// Prove strict checking and source maps using the real compiler configurations.
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'townsquare-build-fixture-'));
if(path.dirname(path.resolve(fixture)) !== path.resolve(os.tmpdir()) || !path.basename(fixture).startsWith('townsquare-build-fixture-')) {
    throw new Error('Invalid build fixture directory');
}
try {
    const imports = path.join(fixture, 'runtime-imports');
    fs.mkdirSync(imports);
    fs.writeFileSync(path.join(imports, 'entry.js'), 'require(\'node:fs\'); require(\'fs/promises\'); require(\'lodash\');');
    verifyRuntimeImports(imports);
    fs.writeFileSync(path.join(imports, 'entry.js'), 'require(\'undeclared-build-fixture\');');
    assert.throws(() => verifyRuntimeImports(imports), /Undeclared runtime dependency/);

    fs.writeFileSync(path.join(fixture, 'value.ts'), 'export const value: number = 42;\nexport function fail(): never { throw new Error(\'source-map fixture\'); }');
    fs.writeFileSync(path.join(fixture, 'consumer.ts'), 'import { value } from \'./value.js\'; export = value;');
    fs.writeFileSync(path.join(fixture, 'tsconfig.json'), JSON.stringify({
        extends: path.join(root, 'tsconfig.build.json'),
        compilerOptions: { rootDir: fixture, outDir: path.join(fixture, 'out'), types: [] },
        files: ['value.ts', 'consumer.ts'], include: [], exclude: []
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

    fs.writeFileSync(path.join(fixture, 'legacy.js'), 'module.exports = 42;');
    for(const config of ['tsconfig.build.json', 'tsconfig.test.json']) {
        fs.writeFileSync(path.join(fixture, 'tsconfig.json'), JSON.stringify({
            extends: path.join(root, config),
            compilerOptions: { rootDir: fixture, outDir: path.join(fixture, 'out'), types: [] },
            files: ['legacy.js'], include: [], exclude: []
        }));
        const javascript = spawnSync(process.execPath, args, { encoding: 'utf8', windowsHide: true });
        assert.notStrictEqual(javascript.status, 0, `${config} must reject JavaScript inputs`);
        assert(javascript.stdout.includes('TS6504'), 'Expected a JavaScript-input diagnostic');
    }

    // Also catch JS that TS-only include patterns would otherwise silently skip.
    for(const directory of ['server', 'test', 'features', 'types', 'tools']) {
        fs.mkdirSync(path.join(fixture, directory));
    }
    fs.writeFileSync(path.join(fixture, 'tools/build.js'), 'module.exports = 42;');
    checkSource(fixture); // Deliberate Node build tooling is outside the application.
    for(const filename of ['index.js', 'version.cjs', 'server/legacy.js', 'test/legacy.spec.js', 'features/legacy.mjs', 'types/legacy.jsx']) {
        const target = path.join(fixture, filename);
        fs.writeFileSync(target, '');
        assert.throws(() => checkSource(fixture), /sources must be TypeScript/, `Missed ${filename}`);
        fs.unlinkSync(target);
    }
} finally {
    fs.rmSync(fixture, { recursive: true, force: true });
}
console.log(`Build verified: CommonJS entries, source maps, root paths, and ${Object.keys(compiled).length} card codes`);
