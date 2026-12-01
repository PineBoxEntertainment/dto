import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path = require('node:path');
import { calculateStats, main as statsMain } from '../../server/stats.js';
import { parseDeck, importDecks } from '../../server/scripts/addDeckFromDtdb.js';
import { parseOptions, createDataSource, createImageSource } from '../../server/scripts/fetchdata.js';
import { fetchClient } from '../../server/scripts/fetchclient.js';
import { cards, packs, decks } from '../../server/scripts/data.js';
import CardImport = require('../../server/scripts/fetchdata/CardImport.js');
import JsonCardSource = require('../../server/scripts/fetchdata/JsonCardSource.js');
import ImportStandaloneDecks = require('../../server/scripts/importstandalonedecks.js');
import paths = require('../../server/paths.js');

describe('Typed operational scripts', () => {
    let directory: string;
    beforeEach(async () => {
        directory = await mkdtemp(path.join(tmpdir(), 'townsquare-scripts-'));
    });
    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it('counts current string outfits and legacy outfit objects, including rejected games', () => {
        const players = [{ name: 'one', outfit: 'Law Dogs' }, { name: 'two', outfit: { title: 'Sloane Gang' } }];
        const result = calculateStats([{ players, winner: 'one' }, { players, winner: 'two' }, { players }, { players: [players[0]], winner: 'one' }]);
        expect(result.rejected).toEqual({ singlePlayer: 1, noWinner: 1 });
        expect(result.outfitWinRates).toEqual([
            { name: 'Law Dogs', wins: 1, losses: 1, winRate: 50 },
            { name: 'Sloane Gang', wins: 1, losses: 1, winRate: 50 }
        ]);
    });

    it('rejects missing dates before opening the database', async () => {
        let error: unknown;
        try {
            await statsMain([]);
        } catch(caught) {
            error = caught;
        }
        expect(String(error)).toContain('Must provide start and end date');
    });

    it('parses markdown quantities and starting cards into numeric deck entries', async () => {
        const filename = path.join(directory, 'deck.md');
        await writeFile(filename, '# Test\n[Law Dogs](http://dtdb.co/en/card/01001)\n* 2x [Dude](http://dtdb.co/en/card/01002)*\n');
        const deck = await parseDeck(filename);
        expect(deck.outfit.code).toBe('01001');
        expect(deck.drawCards).toEqual([{ card: { code: '01002' }, count: 2, starting: 1 }]);
        const inserted: string[] = [];
        await importDecks([deck, { ...deck, name: 'Second' }], { insertOne: async item => {
            inserted.push(item.name);
        } });
        expect(inserted).toEqual(['Test', 'Second']);
    });

    it('validates local JSON and loads the real card/deck datasets without database writes', () => {
        const source = new JsonCardSource(paths.resolve('dtdb-data'));
        expect(source.getCards().length).toBeGreaterThan(900);
        expect(source.getPtPacks().every(pack => pack.isPt)).toBe(true);
        expect(() => cards([{ code: 'x' }])).toThrow();
        expect(() => packs([{ name: 'missing code' }])).toThrow();
        expect(() => decks([{ name: 'incomplete' }])).toThrow();
        const importer = new ImportStandaloneDecks({ close: async () => undefined }, {
            getByStandaloneId: async () => null, createStandalone: async deck => deck
        });
        expect(importer.loadDecks().length).toBeGreaterThan(0);
    });

    it('preserves CLI options and rejects unknown sources', () => {
        const options = parseOptions(['--no-images', '--is-pt', '--card-dir', directory]);
        expect(options['is-pt']).toBe(true);
        expect(options['card-dir']).toBe(directory);
        expect(createImageSource(options).constructor.name).toBe('NoImageSource');
        expect(() => createDataSource({ ...options, 'card-source': 'unknown' })).toThrow();
        expect(() => parseOptions(['--unknown'])).toThrow();
    });

    it('imports only matching images without changing stored cards or packs', async () => {
        const options = parseOptions(['--only-images', '--only-pack', 'WoW']);
        const card = {code: '26001', title: 'Fort 51', type: 'Outfit', type_code: 'outfit' as const, pack_code: 'WoW'};
        const saved: string[] = [];
        const db = {close: jasmine.createSpy('close').and.returnValue(Promise.resolve())};
        const writes = {replaceCards: jasmine.createSpy('replaceCards'), replacePacks: jasmine.createSpy('replacePacks')};
        const importer = new CardImport(db, {
            getCards: () => [card, {...card, code: '01001', pack_code: 'DTR'}], getPtCards: () => [],
            getPacks: () => [], getPtPacks: () => []
        }, {fetchImage: async card => {
            saved.push(card.code);
        }}, directory, false, writes, options);
        await importer.import();
        expect(saved).toEqual(['26001']);
        expect(writes.replaceCards).not.toHaveBeenCalled();
        expect(writes.replacePacks).not.toHaveBeenCalled();
        expect(db.close).toHaveBeenCalledTimes(1);
        expect(() => parseOptions(['--only-pack', 'WoW', '--except-pack', 'DTR'])).toThrow();
    });

    it('waits for images and both collections before closing the import connection', async () => {
        const order: string[] = [];
        const card = { code: '01001', title: 'Test', type: 'Outfit', type_code: 'outfit' as const };
        const importer = new CardImport({ close: async () => {
            order.push('close');
        } }, {
            getCards: () => [card], getPtCards: () => [], getPacks: () => [], getPtPacks: () => []
        }, { fetchImage: async () => {
            order.push('image');
        } }, directory, false, {
            replaceCards: async data => {
                order.push('cards'); return data;
            },
            replacePacks: async data => {
                order.push('packs'); return data;
            }
        });
        await importer.import();
        expect(order[order.length - 1]).toBe('close');
        expect(order).toContain('image');
    });

    it('settles parallel writes and closes once when an import fails', async () => {
        const order: string[] = [];
        const importer = new CardImport({ close: async () => {
            order.push('close');
        } }, {
            getCards: () => [], getPtCards: () => [], getPacks: () => [], getPtPacks: () => []
        }, { fetchImage: async () => undefined }, directory, false, {
            replaceCards: async () => {
                throw new Error('write failed');
            },
            replacePacks: async data => {
                await Promise.resolve(); order.push('packs'); return data;
            }
        });
        let error: unknown;
        try {
            await importer.import();
        } catch(caught) {
            error = caught;
        }
        expect(String(error)).toContain('write failed');
        expect(order).toEqual(['packs', 'close']);
    });

    it('downloads named assets and source maps into the application layout', async () => {
        const requested: string[] = [];
        const fetcher: typeof fetch = async input => {
            const url = new URL(String(input));
            requested.push(url.pathname);
            if(url.pathname === '/vendor-assets.json') {
                return Response.json({ vendor: { js: '/js/vendor.js' } });
            }
            if(url.pathname === '/assets.json') {
                return Response.json({ bundle: { js: '/js/main.js', css: '/css/main.css' } });
            }
            return new Response('asset:' + url.pathname);
        };
        await mkdir(path.join(directory, 'public'));
        await fetchClient('https://example.invalid', directory, fetcher);
        expect(await readFile(path.join(directory, 'public/js/main.js'), 'utf8')).toBe('asset:/js/main.js');
        expect(requested).toContain('/js/vendor.js.map');
        expect(requested).toContain('/css/main.css');
    });

    it('rejects HTTP failures and asset traversal before writing assets', async () => {
        let error: unknown;
        try {
            await fetchClient('https://example.invalid', directory, async () => new Response('', { status: 404 }));
        } catch(caught) {
            error = caught;
        }
        expect(String(error)).toContain('HTTP 404');
        try {
            await fetchClient('https://example.invalid', directory, async () => Response.json({ vendor: { js: '../escape.js' } }));
        } catch(caught) {
            error = caught;
        }
        expect(String(error)).toContain('Invalid client asset path');
    });
});
