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
        const cards = source.getCards();
        const byCode = code => {
            const card = cards.find(card => card.code === code);
            if(!card) {
                throw new Error(`Missing browser fixture card ${code}`);
            }
            return card;
        };
        const filler = personalDeck.drawCards.filter(entry => !['26023', '09022', '09033'].includes(entry.card.code))
            .map(entry => ({ ...entry, starting: 0 }));
        let toRemove = filler.reduce((sum, entry) => sum + entry.count, 0) - 46;
        for(const entry of [...filler].reverse()) {
            const removed = Math.min(Math.max(toRemove, 0), entry.count);
            entry.count -= removed; toRemove -= removed;
        }
        const harryDeck = { outfit: cards.find(card => card.title === 'The Sloane Gang' && card.type_code === 'outfit'),
            drawCards: [...filler.filter(entry => entry.count > 0), { card: byCode('26023'), count: 1, starting: 1 },
                { card: byCode('09022'), count: 1, starting: 1 }, { card: byCode('09033'), count: 4, starting: 0 }] };
        await db.collection('decks').insertMany(['client_e2e', 'probe_e2e'].map(username => ({ ...harryDeck, username,
            name: 'Harry control test deck', lastUpdated: new Date() })));
    } finally {
        await connection.close();
    }
};
