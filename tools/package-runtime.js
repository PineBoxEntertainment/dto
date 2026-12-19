/* eslint no-console: 0 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

function packageRuntime(clientDirectory, assetsDirectory) {
    const root = fs.realpathSync(path.resolve(__dirname, '..'));
    const output = path.join(root, '.release');
    if(path.dirname(output) !== root || (fs.existsSync(output) && fs.lstatSync(output).isSymbolicLink())) {
        throw new Error('Unsafe runtime output directory');
    }
    for(const required of ['dist/index.js', 'dist/version.json', 'dist/server/gamenode/index.js', 'dtdb-data/dtr-packs.json']) {
        if(!fs.existsSync(path.join(root, required))) {
            throw new Error('Missing runtime input: ' + required);
        }
    }
    const client = clientDirectory ? path.resolve(clientDirectory) : path.join(root, 'client', 'dist');
    if(!fs.existsSync(path.join(client, 'index.html'))) {
        throw new Error('Build the client first and supply its dist directory, or populate public/index.html');
    }
    const readMetadata = filename => JSON.parse(fs.readFileSync(filename, 'utf8'));
    assert.deepStrictEqual(readMetadata(path.join(client, 'server-version.json')), readMetadata(path.join(root, 'dist/version.json')),
        'Client release does not match the compiled server; rebuild the client with matching server metadata');
    const assets = assetsDirectory ? path.resolve(assetsDirectory) :
        (fs.existsSync(path.join(client, 'img/cards/cardback.jpg')) ? client : path.resolve(client, '..', 'assets'));
    for(const filename of ['img/cards/cardback.jpg', 'img/icons/ghostrock.png']) {
        if(!fs.existsSync(path.join(assets, filename))) {
            throw new Error('Missing client static asset: ' + filename +
                '; supply the client assets directory as the second argument, or populate public/ with the build and static assets');
        }
    }
    fs.rmSync(output, { recursive: true, force: true });
    fs.mkdirSync(output);
    const copy = (source, destination) => fs.cpSync(source, destination, {
        recursive: true, filter: filename => !['.git', 'node_modules', 'logs'].includes(path.basename(filename))
    });
    for(const filename of ['package.json', 'package-lock.json', 'version.json', 'ecosystem.config.cjs']) {
        copy(path.join(root, filename), path.join(output, filename));
    }
    copy(path.join(root, 'dist'), path.join(output, 'dist'));
    copy(path.join(root, 'dtdb-data'), path.join(output, 'dtdb-data'));
    fs.mkdirSync(path.join(output, 'config'));
    copy(path.join(root, 'config/default.json5'), path.join(output, 'config/default.json5'));
    copy(assets, path.join(output, 'public'));
    if(fs.existsSync(path.join(root, 'public'))) {
        copy(path.join(root, 'public'), path.join(output, 'public'));
    }
    copy(client, path.join(output, 'public'));
    // Keep original source locations available to source maps without shipping
    // local configuration, databases, logs, tests, or development dependencies.
    fs.cpSync(path.join(root, 'server'), path.join(output, 'server'), {
        recursive: true, filter: filename => fs.statSync(filename).isDirectory()
            ? path.basename(filename) !== 'logs' : filename.endsWith('.ts')
    });
    fs.mkdirSync(path.join(output, 'server/logs'));
    copy(path.join(root, 'index.ts'), path.join(output, 'index.ts'));
    copy(path.join(root, 'version.ts'), path.join(output, 'version.ts'));
    return output;
}
if(require.main === module) {
    console.info('Prepared local runtime at ' + packageRuntime(process.argv[2], process.argv[3]));
}

module.exports = { packageRuntime };
