/* eslint no-console: 0 */
const fs = require('fs');
const path = require('path');

function releaseMetadata(build, releaseDate) {
    if(typeof build !== 'string' || !/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(build)) {
        throw new Error('Invalid release build');
    }
    if(typeof releaseDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(releaseDate) ||
        !Number.isFinite(Date.parse(releaseDate)) || new Date(releaseDate).toISOString().slice(0, 10) !== releaseDate) {
        throw new Error('Invalid release date');
    }
    return { releaseDate, build };
}
function main(args = process.argv.slice(2)) {
    const root = path.resolve(__dirname, '..');
    const dev = args.includes('--dev');
    const dateOption = args.find(arg => arg.startsWith('--date='));
    const releaseDate = dateOption ? dateOption.slice(7) : new Date().toISOString().slice(0, 10);
    const build = require(path.join(root, 'package.json')).version + (dev ? '-dev' : '');
    fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify(releaseMetadata(build, releaseDate), null, 2) + '\n');
}
if(require.main === module) {
    main(); 
}

module.exports = { releaseMetadata, main };
