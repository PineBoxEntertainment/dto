const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const ts = require('typescript');
const fs = require('node:fs');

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
    const declarations = config === 'tsconfig.json'
        ? fs.readdirSync(path.join(root, 'types')).filter(file => file.endsWith('.d.ts')).map(file => path.join(root, 'types', file))
        : [path.join(root, 'types/assets.d.ts')];
    const program = ts.createProgram([filename, ...declarations], parsed.options, host);
    return ts.getPreEmitDiagnostics(program);
}

test('browser checking accepts typed JSX and styles, rejects wrong props and server/test globals', () => {
    const source = "import RadioButton from './Components/Form/RadioButton'; import './less/site.less';";
    assert.deepEqual(diagnostics('tsconfig.json', source + ' const element = <RadioButton selected />;', '.tsx'), []);
    assert(diagnostics('tsconfig.json', source + ' const element = <RadioButton selected="yes" />;', '.tsx').some(d => d.code === 2769 || d.code === 2322));
    const globals = diagnostics('tsconfig.json', "import './ReduxActions/socket'; process.cwd(); describe('test', () => {});");
    assert(globals.filter(d => d.code === 2591 || d.code === 2593 || d.code === 2582 || d.code === 2304).length >= 2);
    assert(diagnostics('tsconfig.json', "import './missing-style.lss';").some(d => d.code === 2882));
});

test('Node tooling checking has Node globals and excludes browser globals', () => {
    assert.deepEqual(diagnostics('tsconfig.tools.json', 'const cwd: string = process.cwd();'), []);
    assert(diagnostics('tsconfig.tools.json', 'document.title = "wrong environment";').some(d => d.code === 2584 || d.code === 2304));
});

test('socket commands preserve argument pairing and hidden cards exclude identity fields', () => {
    const socket = "import type {ClientSocket} from './contracts/socket'; declare const socket: ClientSocket;";
    assert.deepEqual(diagnostics('tsconfig.json', socket + "socket.emit('game', 'drop', 'card', 'hand', null, null);"), []);
    assert(diagnostics('tsconfig.json', socket + "socket.emit('game', 'changeStat', 'ghostrock', 'one');").length > 0);
    assert(diagnostics('tsconfig.json', socket + "socket.emit('startgame', 1);").length > 0);
    assert(diagnostics('tsconfig.json', "import type {HiddenCard} from './contracts/game'; const card: HiddenCard = {uuid:'x',tokens:{},facedown:true,code:'private'};").length > 0);
    const menu = "import type {CardMenuButton} from './contracts/game'; const menu: CardMenuButton = ";
    assert.deepEqual(diagnostics('tsconfig.json', menu + "{text:'Use ability',method:'useAbility',disabled:true,menuIcon:null};"), []);
    assert(diagnostics('tsconfig.json', menu + '{menuIcon:false};').some(d => d.code === 2322));
});

test('captured-wire compiler checks reject malformed handoffs and card responses', () => {
    const checkWireFixtures = require('./check-wire-fixtures.cjs');
    const handoff = { address: '127.0.0.1', port: 5000, protocol: 'http', name: 'node1', authToken: 'test-token', gameId: 'game' };
    assert.deepEqual(checkWireFixtures({ handoff }), ['handoff']);
    assert.throws(() => checkWireFixtures({ handoff: { ...handoff, port: false } }), /not assignable/);
    assert.throws(() => checkWireFixtures({ cards: { success: true, cards: { missing: { code: 'missing' } } } }), /missing|not assignable/);
});

test('API descriptors preserve request and success action pairing', () => {
    const source = "import type {ApiRequest} from './ReduxActions/types';";
    assert.deepEqual(diagnostics('tsconfig.json', source + "const action: ApiRequest = {types:['LOGIN_ACCOUNT','ACCOUNT_LOGGEDIN'],APIParams:{url:'/api/account/login'}};"), []);
    assert(diagnostics('tsconfig.json', source + "const action: ApiRequest = {types:['LOGIN_ACCOUNT','DECK_SAVED'],APIParams:{url:'/api/account/login'}};").some(d => d.code === 2322));
});

test('typed action creators check command tuples and socket callbacks', () => {
    const source = "import {sendGameMessage,sendSocketMessage} from './ReduxActions/socket';";
    assert.deepEqual(diagnostics('tsconfig.json', source + "sendGameMessage('drop','card','hand',null,null);sendSocketMessage('selectdeck','game','deck',true);"), []);
    assert(diagnostics('tsconfig.json', source + "sendGameMessage('changeStat','control','three');").some(d => d.code === 2345));
    assert(diagnostics('tsconfig.json', source + "sendSocketMessage('selectdeck','game',123);").some(d => d.code === 2345));
});
