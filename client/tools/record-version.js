const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
if(!fs.existsSync(path.join(root, 'dist/index.html'))) {
    throw new Error('Build the client before recording release metadata');
}
fs.copyFileSync(path.join(root, 'version.json'), path.join(root, 'dist/server-version.json'));
