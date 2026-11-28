const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');

function diagnostics(config, code, extension = '.ts') {
    const filename = path.join(root, 'typecheck-probe' + extension);
    const input = ts.readConfigFile(path.join(root, config), ts.sys.readFile);
    assert.equal(input.error, undefined);
    const parsed = ts.parseJsonConfigFileContent(input.config, ts.sys, root);
    assert.deepEqual(parsed.errors, []);
    const host = ts.createCompilerHost(parsed.options);
    const read = host.readFile.bind(host);
    const exists = host.fileExists.bind(host);
    const source = host.getSourceFile.bind(host);
    host.readFile = file => path.resolve(file) === filename ? code : read(file);
    host.fileExists = file => path.resolve(file) === filename || exists(file);
    host.getSourceFile = (file, languageVersion, ...args) => path.resolve(file) === filename
        ? ts.createSourceFile(file, code, languageVersion, true) : source(file, languageVersion, ...args);
    const program = ts.createProgram([filename, path.join(root, 'types/assets.d.ts')], parsed.options, host);
    return ts.getPreEmitDiagnostics(program);
}

test('browser checking accepts typed JSX and styles, rejects wrong props and server/test globals', () => {
    const source = "import RadioButton from './Components/Form/RadioButton'; import './less/site.less';";
    assert.deepEqual(diagnostics('tsconfig.json', source + ' const element = <RadioButton selected />;', '.tsx'), []);
    assert(diagnostics('tsconfig.json', source + ' const element = <RadioButton selected="yes" />;', '.tsx').some(d => d.code === 2769 || d.code === 2322));
    const globals = diagnostics('tsconfig.json', "process.cwd(); describe('test', () => {});");
    assert(globals.filter(d => d.code === 2591 || d.code === 2593 || d.code === 2582 || d.code === 2304).length >= 2);
    assert(diagnostics('tsconfig.json', "import './missing-style.lss';").some(d => d.code === 2882));
});

test('Node tooling checking has Node globals and excludes browser globals', () => {
    assert.deepEqual(diagnostics('tsconfig.tools.json', 'const cwd: string = process.cwd();'), []);
    assert(diagnostics('tsconfig.tools.json', 'document.title = "wrong environment";').some(d => d.code === 2584 || d.code === 2304));
});
