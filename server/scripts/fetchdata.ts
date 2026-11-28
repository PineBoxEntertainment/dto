import { parseArgs } from 'node:util';
import monk from 'monk';
import paths = require('../paths.js');
import CardService = require('../services/CardService.js');
import config = require('../config.js');
import CardImport = require('./fetchdata/CardImport.js');
import DtDbImageSource = require('./fetchdata/DtDbImageSource.js');
import PTDbImageSource = require('./fetchdata/PTDbImageSource.js');
import JsonCardSource = require('./fetchdata/JsonCardSource.js');
import NoImageSource = require('./fetchdata/NoImageSource.js');

export function parseOptions(args: string[]) {
    const values = parseArgs({ args, options: {
        'card-source': { type: 'string', default: 'json' },
        'card-dir': { type: 'string', default: paths.resolve('dtdb-data') },
        'image-source': { type: 'string', default: 'dtdb' },
        'image-dir': { type: 'string', default: paths.resolve('public', 'img', 'cards') },
        'only-images': { type: 'boolean', default: false },
        'replace-cards': { type: 'boolean', default: true },
        'replace-packs': { type: 'boolean', default: true },
        'no-replace-cards': { type: 'boolean' },
        'no-replace-packs': { type: 'boolean' },
        'only-pack': { type: 'string' },
        'except-pack': { type: 'string' },
        username: { type: 'string' },
        password: { type: 'string' },
        'no-images': { type: 'boolean', default: false },
        'is-pt': { type: 'boolean', default: false }
    } }).values;
    if(values['only-pack'] && values['except-pack']) {
        throw new Error('Choose either --only-pack or --except-pack');
    }
    if(values['no-replace-cards']) {
        values['replace-cards'] = false;
    }
    if(values['no-replace-packs']) {
        values['replace-packs'] = false;
    }
    return values;
}
type Options = ReturnType<typeof parseOptions>;
export function createDataSource(options: Options) {
    if(options['card-source'] === 'json') {
        return new JsonCardSource(options['card-dir']);
    }
    throw new Error(`Unknown card source '${options['card-source']}'`);
}
export function createImageSource(options: Options) {
    if(options['no-images'] || options['image-source'] === 'none') {
        return new NoImageSource();
    }
    if(options['image-source'] === 'dtdb') {
        return new DtDbImageSource();
    }
    if(options['image-source'] === 'ptdb') {
        if(!options.username || !options.password) {
            throw new Error('PTDB requires a username and password');
        }
        return new PTDbImageSource(options.username, options.password);
    }
    throw new Error(`Unknown image source '${options['image-source']}'`);
}
export async function main(args = process.argv.slice(2)) {
    const options = parseOptions(args);
    const dataSource = createDataSource(options);
    const imageSource = createImageSource(options);
    const db = monk(config.dbPath || 'mongodb://127.0.0.1:27017/townsquare');
    await new CardImport(db, dataSource, imageSource, options['image-dir'], options['is-pt'], new CardService(db), options).import();
}
if(require.main === module) {
    main().catch((error: unknown) => {
        console.error('Unable to fetch data', error); process.exitCode = 1;
    });
}
