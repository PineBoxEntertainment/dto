const path = require('node:path');
const ts = require('typescript');

const types = {
    cards: 'Api.ApiResponses["cards"]', packs: 'Api.ApiResponses["packs"]',
    decks: 'Api.ApiResponses["decks"]', restrictedList: 'Api.ApiResponses["restrictedList"]',
    checkauth: 'Api.ApiResponses["checkauth"]', login: 'Api.ApiResponses["login"]',
    pending: 'Game.PendingGameState', running: 'Game.RunningGameState', handoff: 'Socket.Handoff',
    games: 'Game.GameSummary[]', users: 'Data.UserSummary[]'
};

module.exports = function checkWireFixtures(fixtures) {
    const root = path.resolve(__dirname, '..');
    const filename = path.join(root, 'wire-fixtures-probe.ts');
    const source = ["import type * as Api from './contracts/api';", "import type * as Game from './contracts/game';",
        "import type * as Socket from './contracts/socket';", "import type * as Data from './contracts/data';"];
    for(const [key, value] of Object.entries(fixtures)) {
        if(!Object.hasOwn(types, key)) {
            throw new Error(`Unknown contract fixture ${key}`);
        }
        // A constrained generic checks the wire shape without rejecting extra
        // server fields the browser does not consume. No cast hides type errors.
        source.push(`function check_${key}<Value extends ${types[key]}>(_value: Value): void {}`);
        source.push(`check_${key}(${JSON.stringify(value)});`);
    }
    const input = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile);
    if(input.error) {
        throw new Error(ts.flattenDiagnosticMessageText(input.error.messageText, '\n'));
    }
    const config = ts.parseJsonConfigFileContent(input.config, ts.sys, root);
    const host = ts.createCompilerHost(config.options);
    const original = host.getSourceFile.bind(host);
    host.getSourceFile = (file, version, ...args) => path.resolve(file) === filename
        ? ts.createSourceFile(file, source.join('\n'), version, true) : original(file, version, ...args);
    const program = ts.createProgram([filename], config.options, host);
    const diagnostics = [...config.errors, ...ts.getPreEmitDiagnostics(program)];
    if(diagnostics.length) {
        throw new Error(ts.formatDiagnostics(diagnostics, {
            getCanonicalFileName: file => file, getCurrentDirectory: () => root, getNewLine: () => '\n'
        }));
    }
    return Object.keys(fixtures);
};
