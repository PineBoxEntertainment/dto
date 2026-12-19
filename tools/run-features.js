/* eslint no-console: 0 */
const fs = require('fs');
const path = require('path');
const { randomBytes } = require('crypto');
const { spawnSync } = require('child_process');
const { MongoClient } = require('mongodb');

async function main() {
    const root = path.resolve(__dirname, '..');
    const database = 'townsquare_cucumber_' + Date.now() + '_' + randomBytes(5).toString('hex');
    if(!/^townsquare_cucumber_\d+_[a-f0-9]+$/.test(database)) {
        throw new Error('Unsafe Cucumber database name');
    }
    const address = new URL(process.env.TOWNSQUARE_CUCUMBER_MONGO || 'mongodb://127.0.0.1:27017');
    if(address.protocol !== 'mongodb:' || !['localhost', '127.0.0.1', '[::1]'].includes(address.hostname)) {
        throw new Error('Cucumber requires a local MongoDB instance');
    }
    address.pathname = '/' + database;
    const uri = address.toString();
    const fixture = fs.mkdtempSync(path.join(root, 'testoutput/cucumber-'));
    if(path.dirname(fixture) !== path.join(root, 'testoutput') || !path.basename(fixture).startsWith('cucumber-')) {
        throw new Error('Unsafe Cucumber fixture directory');
    }
    try {
        fs.mkdirSync(path.join(fixture, 'config'));
        fs.mkdirSync(path.join(fixture, 'public/img/avatar'), { recursive: true });
        fs.writeFileSync(path.join(fixture, 'package.json'), JSON.stringify({ name: 'townsquare' }));
        const config = { dbPath: uri, secret: 'isolated-cucumber-secret', hmacSecret: 'isolated-cucumber-hmac',
            appName: 'Cucumber fixture', requireActivation: true, emailKey: '', emailBlockKey: '', sentryDsn: '' };
        fs.writeFileSync(path.join(fixture, 'config/default.json'), JSON.stringify(config));
        fs.writeFileSync(path.join(fixture, 'config/test.json'), '{}');
        const child = spawnSync(process.execPath, ['--enable-source-maps',
            path.join(root, 'node_modules/cucumber/bin/cucumber-js'), 'features/*.feature',
            '--require', '.test-dist/features/step_definitions/*.js', '--format', 'progress'], {
            cwd: root, stdio: 'inherit', windowsHide: true, timeout: 60000, env: { ...process.env,
                NODE_ENV: 'test', TEST: 'false', NODE_CONFIG: JSON.stringify(config),
                TOWNSQUARE_ROOT: fixture, NODE_CONFIG_DIR: path.join(fixture, 'config'),
                TOWNSQUARE_LOG_DIR: path.join(root, 'testoutput/logs'), TOWNSQUARE_CUCUMBER_DB: uri }
        });
        if(child.error) {
            throw child.error;
        }
        process.exitCode = child.status === null ? 1 : child.status;
    } finally {
        // Drop only this run's generated database, even if setup or a scenario failed.
        try {
            const client = await MongoClient.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true,
                serverSelectionTimeoutMS: 3000, connectTimeoutMS: 3000 });
            try {
                await client.db(database).dropDatabase();
            } finally {
                await client.close();
            }
        } finally {
            fs.rmSync(fixture, { recursive: true, force: true });
        }
        console.info('Stopped the local API fixture and removed its temporary database/files.');
    }
}
if(require.main === module) {
    main().catch(error => {
        console.error(error); process.exitCode = 1;
    });
}
