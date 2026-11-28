import assert = require('node:assert/strict');
import type {Server as HttpServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {BeforeAll, AfterAll, Before, setDefaultTimeout} from 'cucumber';
import monk from 'monk';
import type {IMonkManager, ICollection} from 'monk';
import type {StoredUserData} from '../../server/types/user.js';
import Server = require('../../server/server.js');
import sendgrid = require('@sendgrid/mail');
import * as util from '../../server/util.js';

let db: IMonkManager;
let http: HttpServer;
let users: ICollection<StoredUserData>;
let origin: string;
let emailCount = 0;
const originalSend = sendgrid.send;
const originalRequest = util.httpRequest;
function replaceRequest(replacement: typeof util.httpRequest) {
    assert.ok(Reflect.set(util, 'httpRequest', replacement), 'Cannot install the isolated HTTP fixture');
}

function databaseUri() {
    const uri = process.env.TOWNSQUARE_CUCUMBER_DB;
    assert.ok(uri, 'Run Cucumber through npm run test:features');
    const parsed = new URL(uri);
    assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname));
    assert.match(parsed.pathname, /^\/townsquare_cucumber_[a-z0-9_]+$/);
    return uri;
}

// Avatar downloads are the only HTTP helper needed by these account scenarios.
// Retain both real overloads and reject every unexpected external request.
function avatarRequest(url: string, options: {encoding: null}): Promise<Buffer>;
function avatarRequest(url: string, options?: object): Promise<string>;
function avatarRequest(url: string, options?: {encoding?: unknown}): Promise<Buffer | string> {
    assert.ok(url.startsWith('https://www.gravatar.com/avatar/'), 'Unexpected external request');
    assert.equal(options?.encoding, null);
    return Promise.resolve(Buffer.from('isolated avatar fixture'));
}

setDefaultTimeout(10000);
BeforeAll(async () => {
    db = monk(databaseUri());
    users = db.get<StoredUserData>('users');
    sendgrid.send = async () => {
        emailCount++;
        return [{statusCode: 202, body: {}, headers: {}}, {}];
    };
    replaceRequest(avatarRequest);
    http = new Server(true, db).init({db});
    await new Promise<void>((resolve, reject) => {
        http.once('error', reject);
        http.listen(0, '127.0.0.1', () => {
            http.off('error', reject); resolve();
        });
    });
    origin = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
});

Before(async () => {
    // This collection belongs to the uniquely named database created by the runner.
    await users.remove({});
    await users.insert({username: 'existinguser', email: 'valid@example.com', verified: true});
});

AfterAll(async () => {
    try {
        if(http?.listening) {
            await new Promise<void>((resolve, reject) => http.close(error => error ? reject(error) : resolve()));
        }
    } finally {
        sendgrid.send = originalSend;
        replaceRequest(originalRequest);
        if(db) {
            await db.close();
        }
    }
});

export function getUsers() {
    assert.ok(users); return users;
}
export function getOrigin() {
    assert.ok(origin); return origin;
}
export function getEmailCount() {
    return emailCount;
}
