import fs = require('node:fs');
import path = require('node:path');

function isApplicationRoot(directory: string): boolean {
    const manifest = path.join(directory, 'package.json');
    if(!fs.existsSync(manifest)) {
        return false;
    }
    const contents: unknown = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    return typeof contents === 'object' && contents !== null && 'name' in contents && contents.name === 'townsquare';
}

function findRoot() {
    if(process.env.TOWNSQUARE_ROOT) {
        const configured = path.resolve(process.env.TOWNSQUARE_ROOT);
        if(!isApplicationRoot(configured)) {
            throw new Error('TOWNSQUARE_ROOT must point to the townsquare application directory containing package.json');
        }
        return configured;
    }
    // Source, dist, and .test-dist all live beneath the application manifest.
    let directory = __dirname;
    while(!isApplicationRoot(directory)) {
        const parent = path.dirname(directory);
        if(parent === directory) {
            throw new Error('Cannot locate townsquare package.json; set TOWNSQUARE_ROOT');
        }
        directory = parent;
    }
    return directory;
}

const root = findRoot();

const paths = {
    root,
    resolve: (...segments: string[]) => path.resolve(root, ...segments)
};

export = paths;
