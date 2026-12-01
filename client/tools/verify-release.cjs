const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

module.exports = function verifyRelease(root = path.resolve(__dirname, '..')) {
    const dist = path.join(root, 'dist');
    const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    assert.deepEqual(read('dist/server-version.json'), read('version.json'), 'Built client metadata must match the selected server release');
    const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
    const scripts = [...html.matchAll(/<script[^>]+src=["']?([^"' >]+)["']?[^>]*>/g)].map(match => match[1]).filter(url => !url.startsWith('http'));
    const styles = [...html.matchAll(/<link[^>]+href=["']?([^"' >]+\.css)["']?[^>]*>/g)].map(match => match[1]);
    assert(scripts.length >= 1 && styles.length >= 1, 'Missing production scripts or styles');
    for(const url of [...scripts, ...styles]) {
        const file = path.resolve(dist, url.replace(/^\//, ''));
        assert(file.startsWith(dist + path.sep) && fs.statSync(file).isFile(), 'Missing or unsafe production asset: ' + url);
        if(file.endsWith('.js')) {
            const code = fs.readFileSync(file, 'utf8');
            assert(!/webpackHotUpdate|\$RefreshReg\$|webpack-dev-server\/client|react-refresh\/runtime/.test(code), 'Development instrumentation in production: ' + url);
        }
    }
    return { scripts: scripts.length, styles: styles.length };
};
if(require.main === module) {
    console.info('Verified production client: ' + JSON.stringify(module.exports()));
}
