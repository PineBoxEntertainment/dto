/* eslint no-console: 0 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

function checkRelease(root = path.resolve(__dirname, '..')) {
    const read = filename => JSON.parse(fs.readFileSync(path.join(root, filename), 'utf8'));
    assert.deepStrictEqual(read('version.json'), read('dist/version.json'), 'Source and compiled server metadata differ; rebuild');
    assert.deepStrictEqual(read('public/server-version.json'), read('dist/version.json'), 'Client and server releases differ; build matching artifacts');
    assert(fs.existsSync(path.join(root, 'public/index.html')), 'Missing built client');
    console.info('Client and compiled server release metadata match');
}
if(require.main === module) {
    checkRelease();
}

module.exports = { checkRelease };
