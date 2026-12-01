import { mkdir, writeFile } from 'node:fs/promises';
import path = require('node:path');
import paths = require('../paths.js');

function assetName(value: unknown): string {
    if(typeof value !== 'string' || !/^\/?[a-zA-Z0-9_./-]+$/.test(value) || value.split('/').includes('..')) {
        throw new Error('Invalid client asset path');
    }
    return value.replace(/^\//, '');
}
function manifest(value: unknown, group: string, extensions: string[]) {
    if(typeof value !== 'object' || value === null) {
        throw new Error('Invalid client asset manifest');
    }
    const section: unknown = Reflect.get(value, group);
    if(typeof section !== 'object' || section === null) {
        throw new Error('Invalid client asset manifest');
    }
    return Object.fromEntries(extensions.map(extension => [extension, assetName(Reflect.get(section, extension))]));
}
export async function fetchClient(origin = 'https://doomtown.online', root = paths.root, fetcher: typeof fetch = fetch) {
    async function download(name: string) {
        const response = await fetcher(new URL(name, origin + '/'));
        if(!response.ok) {
            throw new Error(`Unable to fetch ${name}: HTTP ${response.status}`);
        }
        return response;
    }
    async function asset(name: string) {
        const response = await download(name);
        const destination = path.join(root, 'public', name);
        await mkdir(path.dirname(destination), { recursive: true });
        await writeFile(destination, Buffer.from(await response.arrayBuffer()));
    }
    const vendorData: unknown = await (await download('vendor-assets.json')).json();
    const vendor = manifest(vendorData, 'vendor', ['js']);
    await asset(vendor.js);
    await asset(vendor.js + '.map');
    await writeFile(path.join(root, 'vendor-assets.json'), JSON.stringify(vendorData));
    const bundleData: unknown = await (await download('assets.json')).json();
    const bundle = manifest(bundleData, 'bundle', ['js', 'css']);
    await asset(bundle.js);
    await asset(bundle.css);
    await asset(bundle.js + '.map');
    await writeFile(path.join(root, 'assets.json'), JSON.stringify(bundleData));
    console.info('Done!');
}
if(require.main === module) {
    fetchClient().catch((error: unknown) => {
        console.error('Unable to fetch client', error); process.exitCode = 1;
    });
}
