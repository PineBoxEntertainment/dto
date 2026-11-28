const fs = require('fs');
const path = require('path');

function isApplicationRoot(directory) {
    const manifest = path.join(directory, 'package.json');
    return fs.existsSync(manifest) && JSON.parse(fs.readFileSync(manifest, 'utf8')).name === 'townsquare';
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

module.exports = {
    root,
    resolve: (...segments) => path.resolve(root, ...segments)
};
