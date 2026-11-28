const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const server = path.resolve(process.env.TOWNSQUARE_E2E_SERVER_ROOT || path.join(root, '..'));

function contract(filename, name) {
    const source = ts.createSourceFile(filename, fs.readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true);
    const declaration = source.statements.find(node => ts.isInterfaceDeclaration(node) && node.name.text === name);
    assert(declaration, `Missing interface ${name} in ${filename}`);
    return Object.fromEntries(declaration.members.map(member => [member.name.getText(source), {
        optional: !!member.questionToken,
        type: member.type.getText(source).replace(/\s+/g, '').replaceAll('"', "'")
    }]));
}

test('outgoing event and command declarations match the current server', () => {
    for(const name of ['NewGameRequest', 'CardMenuItem', 'GameCommandPayloads', 'ClientToServerEvents']) {
        assert.deepEqual(contract(path.join(root, 'contracts/socket.ts'), name),
            contract(path.join(server, 'server/types/socket.ts'), name), name);
    }
});

test('incoming event names match, while browser payloads use serialized data', () => {
    assert.deepEqual(Object.keys(contract(path.join(root, 'contracts/socket.ts'), 'ServerToClientEvents')).sort(),
        Object.keys(contract(path.join(server, 'server/types/socket.ts'), 'ServerToClientEvents')).sort());
});

test('the compiled server accepts JSON null slots and rejects invalid game commands', () => {
    const serverRequire = createRequire(path.join(server, 'package.json'));
    const { validateClientArguments } = serverRequire('./dist/server/communication/validation.js');
    const drop = JSON.parse(JSON.stringify(['drop', 'card-id', 'hand', undefined, undefined]));
    assert.equal(validateClientArguments('game', drop), true);
    assert.equal(validateClientArguments('selectdeck', ['game-id', 'deck-id', null]), true);
    assert.equal(validateClientArguments('game', ['changeStat', 'ghostrock', 'wrong']), false);
    assert.equal(validateClientArguments('game', ['not-a-command']), false);
});
