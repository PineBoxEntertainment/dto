const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

module.exports = async function seed(serverRoot, uri, password) {
    const serverRequire = createRequire(path.join(serverRoot, 'package.json'));
    const { MongoClient } = serverRequire('mongodb');
    const bcrypt = serverRequire('bcrypt');
    const JsonCardSource = serverRequire('./dist/server/scripts/fetchdata/JsonCardSource.js');
    const dataRoot = path.join(serverRoot, 'dtdb-data');
    const source = new JsonCardSource(dataRoot);
    const standalone = JSON.parse(fs.readFileSync(path.join(dataRoot, 'standalone-decks.json'), 'utf8'));
    const connection = await MongoClient.connect(uri, { useUnifiedTopology: true });
    try {
        const db = connection.db();
        const passwordHash = await bcrypt.hash(password, 4);
        await db.collection('users').insertMany(['client_e2e', 'probe_e2e', 'viewer_e2e'].map(username => ({
            username, email: `${username}@example.invalid`, password: passwordHash,
            registered: new Date('2020-01-01'), verified: true, disabled: false,
            enableGravatar: false, settings: {}, blockList: [],
            permissions: username === 'probe_e2e' ? { canManageNodes: true, canManageEvents: true,
                canEditNews: true, canManageUsers: true, canManagePermissions: true, canManageBanlist: true,
                canManageMotd: true } : {}
        })));
        await db.collection('cards').insertMany(source.getCards());
        await db.collection('packs').insertMany(source.getPacks());
        await db.collection('decks').insertMany(standalone.map(deck => ({...deck, lastUpdated:new Date()})));
        const personalDeck = { ...standalone[0] };
        delete personalDeck.standaloneDeckId;
        await db.collection('decks').insertMany(['client_e2e', 'probe_e2e'].map(username => ({ ...personalDeck, username, name: 'Browser test deck', lastUpdated: new Date() })));
    } finally {
        await connection.close();
    }
};
