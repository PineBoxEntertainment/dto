/* eslint no-console: 0 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const filename = process.env.TOWNSQUARE_VERSION_FILE || path.resolve(root, '../version.json');
if(!fs.existsSync(filename)) {
    if(process.env.TOWNSQUARE_VERSION_FILE || process.env.CI) {
        throw new Error('Server version metadata is required; set TOWNSQUARE_VERSION_FILE');
    }
    console.info('Using checked-in client version metadata; no sibling server checkout found');
} else {
    const metadata = JSON.parse(fs.readFileSync(filename, 'utf8'));
    if(!metadata || typeof metadata.releaseDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(metadata.releaseDate) ||
        !Number.isFinite(Date.parse(metadata.releaseDate)) || new Date(metadata.releaseDate).toISOString().slice(0, 10) !== metadata.releaseDate ||
        typeof metadata.build !== 'string' || !/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(metadata.build)) {
        throw new Error('Invalid server version metadata');
    }
    const target = path.join(root, 'version.json');
    const expected = JSON.stringify({ releaseDate: metadata.releaseDate, build: metadata.build }, null, 2) + '\n';
    if(!fs.existsSync(target) || fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== expected) {
        fs.writeFileSync(target, expected);
    }
}
