const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const verify = require('./verify-release.cjs');

test('production verification rejects incomplete, instrumented and mismatched artifacts', () => {
    const output = path.resolve(__dirname, '../out');
    fs.mkdirSync(output, { recursive: true });
    const root = fs.mkdtempSync(path.join(output, 'release-check-'));
    const save = (file, data) => fs.writeFileSync(path.join(root, file), data);
    const metadata = JSON.stringify({ releaseDate: '2026-10-20', build: '1.2.3' });
    const html = '<script src=/bundle.js></script><link href=/bundle.css rel=stylesheet>';
    fs.mkdirSync(path.join(root, 'dist'));
    save('version.json', metadata); save('dist/server-version.json', metadata);
    save('dist/index.html', html); save('dist/bundle.js', 'console.log("ready");'); save('dist/bundle.css', 'body {}');
    try {
        assert.deepEqual(verify(root), { scripts: 1, styles: 1 });
        save('dist/bundle.js', 'webpackHotUpdate("development");');
        assert.throws(() => verify(root), /Development instrumentation/);
        save('dist/bundle.js', 'console.log("ready");');
        fs.unlinkSync(path.join(root, 'dist/bundle.css'));
        assert.throws(() => verify(root), /ENOENT/);
        save('dist/bundle.css', 'body {}');
        save('dist/server-version.json', '{}');
        assert.throws(() => verify(root), /metadata must match/);
        save('dist/server-version.json', metadata);
        save('dist/index.html', '<script src=/../private.js></script><link href=/bundle.css rel=stylesheet>');
        assert.throws(() => verify(root), /unsafe production asset/);
    } finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});
