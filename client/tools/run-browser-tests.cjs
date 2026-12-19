const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const cryptoAPI = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');
const { createRequire } = require('node:module');
const { setTimeout: delay } = require('node:timers/promises');

const root = path.resolve(__dirname, '..');
const browserEnv = { ...process.env,
    PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(root, 'out', 'playwright') };
const productionClient = process.env.TOWNSQUARE_E2E_CLIENT_MODE === 'production';
const children = [];
let interrupted = false;

function fetchLocal(url, options = {}) {
    return fetch(url, { ...options, signal: AbortSignal.timeout(3000) });
}
for(const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
        interrupted = true;
        // Interrupt the browser worker's entire owned tree on Windows. Service
        // cleanup remains in finally so their PIDs are still available to stopAll.
        const worker = children.find(record => record.name === 'playwright');
        if(worker?.child.pid && worker.child.exitCode === null) {
            if(process.platform === 'win32') {
                spawnSync('taskkill', ['/PID', String(worker.child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
            } else {
                worker.child.kill();
            }
        }
    });
}

function launch(name, executable, args, cwd, env, directory) {
    const output = fs.openSync(path.join(directory, `${name}.log`), 'w');
    const child = spawn(executable, args, { cwd, env, stdio: ['ignore', output, output], windowsHide: true });
    fs.closeSync(output);
    const record = { name, child, error: undefined };
    child.on('error', error => {
        record.error = error; 
    });
    children.push(record);
    return child;
}

async function exited(child) {
    if(child.exitCode !== null || child.signalCode !== null) {
        return child.exitCode;
    }
    return new Promise((resolve, reject) => {
        child.once('error', reject);
        child.once('exit', resolve);
    });
}

async function waitFor(description, check, timeout = 60000) {
    const deadline = Date.now() + timeout;
    while(Date.now() < deadline) {
        if(interrupted) {
            throw new Error('Browser run interrupted');
        }
        for(const record of children) {
            if(record.error || record.child.exitCode !== null || record.child.signalCode !== null) {
                throw new Error(`${record.name} stopped before ${description}; see its log`);
            }
        }
        try {
            if(await check()) {
                return;
            }
        } catch{
            // Services may not accept connections until initialization completes.
        }
        await delay(200);
    }
    throw new Error(`Timed out waiting for ${description}`);
}

async function availablePort() {
    const server = net.createServer();
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    const port = server.address().port;
    await new Promise(resolve => server.close(resolve));
    return port;
}

function mongoExecutable() {
    if(process.env.TOWNSQUARE_E2E_MONGOD) {
        return process.env.TOWNSQUARE_E2E_MONGOD;
    }
    if(process.platform === 'win32') {
        const directory = path.join(process.env.ProgramFiles || 'C:/Program Files', 'MongoDB', 'Server');
        if(fs.existsSync(directory)) {
            for(const version of fs.readdirSync(directory).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))) {
                const executable = path.join(directory, version, 'bin', 'mongod.exe');
                if(fs.existsSync(executable)) {
                    return executable;
                }
            }
        }
    }
    return 'mongod';
}

async function stopAll() {
    for(const { name, child } of [...children].reverse()) {
        if(child.exitCode === null && child.signalCode === null && child.pid) {
            if(process.platform === 'win32') {
                const result = spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, encoding: 'utf8' });
                if(result.status !== 0 && child.exitCode === null && child.signalCode === null) {
                    child.kill();
                }
            } else {
                child.kill('SIGTERM');
            }
            await Promise.race([exited(child), delay(5000)]);
            if(child.exitCode === null && child.signalCode === null) {
                child.kill('SIGKILL');
                await exited(child);
            }
        }
        console.info(`Stopped ${name} (PID ${child.pid || 'not started'})`);
    }
}

async function main() {
    if(Number(process.versions.node.split('.')[0]) !== 24) {
        throw new Error('Client browser tests require Node 24');
    }
    const cli = require.resolve('@playwright/test/cli');
    if(process.argv[2] === '--install') {
        const result = spawnSync(process.execPath, [cli, 'install', 'chromium'], {
            cwd: root, env: browserEnv, stdio: 'inherit', windowsHide: true
        });
        if(result.error) {
            throw result.error;
        }
        process.exitCode = result.status || 0;
        return;
    }
    const serverRoot = path.resolve(process.env.TOWNSQUARE_E2E_SERVER_ROOT || path.join(root, '..'));
    const manifest = JSON.parse(fs.readFileSync(path.join(serverRoot, 'package.json'), 'utf8'));
    if(manifest.name !== 'townsquare') {
        throw new Error('TOWNSQUARE_E2E_SERVER_ROOT must identify a townsquare server checkout');
    }
    const mongod = mongoExecutable();
    const version = spawnSync(mongod, ['--version'], { encoding: 'utf8', windowsHide: true });
    if(version.error || version.status !== 0) {
        throw new Error('Install a compatible local mongod or set TOWNSQUARE_E2E_MONGOD; no existing database is reused');
    }
    const serverRequire = createRequire(path.join(serverRoot, 'package.json'));
    const { MongoClient } = serverRequire('mongodb');
    const directory = path.join(root, 'out', 'e2e', cryptoAPI.randomUUID());
    const mongoDirectory = path.join(directory, 'mongo');
    const configDirectory = path.join(directory, 'config');
    if(path.dirname(mongoDirectory) !== directory || path.dirname(directory) !== path.join(root, 'out', 'e2e')) {
        throw new Error('Refusing to use a database directory outside this test run');
    }
    fs.mkdirSync(mongoDirectory, { recursive: true });
    fs.mkdirSync(configDirectory);
    console.info(`Browser run logs: ${directory}`);
    try {
        const build = launch('server-build', process.execPath, ['tools/build.js', 'production'], serverRoot, process.env, directory);
        if(await exited(build) !== 0) {
            throw new Error('Server build failed; see server-build.log');
        }
        children.pop();
        const contracts = launch('server-contracts', process.execPath, ['--test', 'tools/contracts.test.cjs'], root,
            { ...process.env, TOWNSQUARE_E2E_SERVER_ROOT: serverRoot }, directory);
        if(await exited(contracts) !== 0) {
            throw new Error('Server contract compatibility failed; see server-contracts.log');
        }
        children.pop();
        const [mongoPort, lobbyPort, gamePort, mqPort, clientPort] = await Promise.all(Array.from({ length: 5 }, availablePort));
        if(new Set([mongoPort, lobbyPort, gamePort, mqPort, clientPort]).size !== 5) {
            throw new Error('Port allocation collision; rerun the isolated test command');
        }
        const uri = `mongodb://127.0.0.1:${mongoPort}/townsquare_client_e2e`;
        launch('mongo', mongod, ['--bind_ip', '127.0.0.1', '--port', String(mongoPort),
            '--dbpath', mongoDirectory, '--wiredTigerCacheSizeGB', '0.25'], root, process.env, directory);
        await waitFor('temporary MongoDB', async () => {
            const db = await MongoClient.connect(uri, { useUnifiedTopology: true, serverSelectionTimeoutMS: 500 });
            await db.close();
            return true;
        });
        const password = cryptoAPI.randomUUID();
        await require('./e2e-data.cjs')(serverRoot, uri, password);
        const configuration = { env: 'development', dbPath: uri, host: '127.0.0.1', port: lobbyPort,
            socketioPort: gamePort, mqHost: '127.0.0.1', mqPort, nodeIdentity: 'node1',
            secret: cryptoAPI.randomUUID(), hmacSecret: cryptoAPI.randomUUID(), workerTimeout: 1,
            appName: 'Doomtown Online', minLobbyChatTime: 0, requireActivation: false,
            discordServer: '', discordChannel: '' };
        fs.writeFileSync(path.join(configDirectory, 'default.json'), JSON.stringify(configuration));
        if(productionClient) {
            require('./verify-release.cjs')();
            fs.cpSync(path.join(root, 'assets'), path.join(directory, 'public'), { recursive: true });
            fs.cpSync(path.join(root, 'dist'), path.join(directory, 'public'), { recursive: true });
        }
        const serviceEnv = { ...process.env,
            TOWNSQUARE_E2E_PUBLIC_DIR: productionClient ? path.join(directory, 'public') : '', NODE_ENV: 'development', NODE_CONFIG_DIR: configDirectory,
            NODE_CONFIG: JSON.stringify(configuration), TOWNSQUARE_ROOT: serverRoot,
            TOWNSQUARE_LOG_DIR: path.join(directory, 'application-logs'), HOST: '127.0.0.1', SERVER: 'node1' };
        const lobbyURL = `http://127.0.0.1:${lobbyPort}`;
        fs.mkdirSync(path.join(directory, 'public/img/avatar'), { recursive: true });
        launch('lobby', process.execPath, ['--enable-source-maps', '--require', path.join(root, 'tools/e2e-server-preload.cjs'), path.join(serverRoot, 'dist/index.js')], directory,
            { ...serviceEnv, PORT: String(lobbyPort) }, directory);
        await waitFor('lobby API', async () => (await fetchLocal(`${lobbyURL}/api/cards`)).ok);
        launch('game', process.execPath, ['--enable-source-maps', 'dist/server/gamenode/index.js'], serverRoot,
            { ...serviceEnv, PORT: String(gamePort) }, directory);
        await waitFor('game Socket.IO', async () => (await fetchLocal(`http://127.0.0.1:${gamePort}/node1/socket.io/?EIO=4&transport=polling`)).ok);
        const login = await (await fetchLocal(`${lobbyURL}/api/account/login`, { method: 'POST',
            headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'probe_e2e', password }) })).json();
        if(!login.success) {
            throw new Error('Readiness account login failed');
        }
        const io = require('socket.io-client');
        const release = JSON.parse(fs.readFileSync(path.join(serverRoot, 'version.json'), 'utf8'));
        const probe = io(lobbyURL, { query: { token: login.token, version: release.releaseDate }, reconnection: false });
        let nodes = [];
        probe.on('nodestatus', value => {
            nodes = value; 
        });
        try {
            await waitFor('registered game worker', async () => {
                probe.emit('getnodestatus');
                return nodes.some(node => node.name === 'node1' && node.status === 'active');
            });
        } finally {
            probe.close();
        }
        const clientConfig = path.join(directory, 'webpack.config.cjs');
        fs.writeFileSync(clientConfig, `const config = require(${JSON.stringify(path.join(root, 'webpack.dev.js'))});
module.exports = { ...config, output: { ...config.output, path: ${JSON.stringify(path.join(directory, 'dist'))} },
    devServer: { ...config.devServer, host: '127.0.0.1', port: ${clientPort}, open: false,
        proxy: [{ context: ['/api', '/socket.io'], target: ${JSON.stringify(lobbyURL)} }] } };\n`);
        const clientRelease = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
        fs.writeFileSync(path.join(directory, 'version.json'), JSON.stringify(clientRelease));
        if(clientRelease.releaseDate !== release.releaseDate || clientRelease.build !== release.build) {
            throw new Error('Build/synchronize the client version before browser testing; version.json is not changed by this runner');
        }
        if(!productionClient) {
            launch('client', process.execPath, [require.resolve('webpack-cli/bin/cli.js'), 'serve', '--config', clientConfig],
                root, { ...browserEnv, NODE_ENV: 'development' }, directory);
        }
        const baseURL = productionClient ? lobbyURL : `http://127.0.0.1:${clientPort}`;
        await waitFor('compiled client', async () => (await fetchLocal(baseURL)).ok, 120000);
        const tests = launch('playwright', process.execPath, [cli, 'test', ...process.argv.slice(2)], root,
            { ...browserEnv, TOWNSQUARE_E2E_URL: baseURL, TOWNSQUARE_E2E_RUN_DIR: directory,
                TOWNSQUARE_E2E_PASSWORD: password }, directory);
        const status = await exited(tests);
        process.stdout.write(fs.readFileSync(path.join(directory, 'playwright.log'), 'utf8'));
        process.exitCode = status === 0 ? 0 : 1;
    } finally {
        await stopAll();
        // Only remove the unique database directory that this invocation created.
        fs.rmSync(mongoDirectory, { recursive: true, force: true });
        fs.writeFileSync(path.join(directory, 'cleanup.json'), JSON.stringify({
            stoppedAt: new Date().toISOString(), databaseRemoved: !fs.existsSync(mongoDirectory),
            processes: children.map(({ name, child }) => ({ name, pid: child.pid,
                exitCode: child.exitCode, signalCode: child.signalCode }))
        }, null, 2));
    }
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
