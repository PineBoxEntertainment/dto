const fs = require('fs');
const path = require('path');

// Compiler include patterns alone silently omit new JavaScript files. Check the
// source tree before building so they cannot bypass TypeScript or the test suite.
function checkSource(root = path.resolve(__dirname, '..')) {
    const unexpected = [];
    function visit(directory) {
        for(const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            const filename = path.join(directory, entry.name);
            if(entry.isDirectory()) {
                visit(filename);
            } else if(/\.(?:[cm]?js|jsx)$/i.test(entry.name)) {
                unexpected.push(path.relative(root, filename));
            }
        }
    }
    for(const directory of ['server', 'test', 'features', 'types']) {
        visit(path.join(root, directory));
    }
    for(const entry of fs.readdirSync(root)) {
        if(/^(?:index|version)\.(?:[cm]?js|jsx)$/i.test(entry)) {
            unexpected.push(entry);
        }
    }
    if(unexpected.length) {
        throw new Error(`Application and test sources must be TypeScript:\n${unexpected.sort().join('\n')}`);
    }
}

if(require.main === module) {
    checkSource();
}

module.exports = checkSource;
