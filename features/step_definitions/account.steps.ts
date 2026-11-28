import {Given, When, Then} from 'cucumber';
import assert = require('node:assert/strict');
import {randomBytes} from 'node:crypto';
import moment = require('moment');
import type {StoredUserData} from '../../server/types/user.js';
import {getUsers, getEmailCount} from '../support/harness.js';
import {postToEndpoint, type ApiResult} from './request.js';

interface World {
    requestBody: Record<string, unknown>;
    result?: ApiResult;
    currentUser?: StoredUserData;
    initialEmails: number;
}
function validDetails(body: Record<string, unknown>) {
    body.username = 'u' + randomBytes(6).toString('hex');
    body.email = randomBytes(8).toString('hex') + '@example.invalid';
    body.password = randomBytes(12).toString('hex');
}
async function fetchUser(username: unknown) {
    assert.ok(typeof username === 'string');
    const user = await getUsers().findOne({username});
    assert.ok(user, 'Expected the scenario account to exist');
    return user;
}
function result(world: World) {
    assert.ok(world.result); return world.result;
}
function currentUser(world: World) {
    assert.ok(world.currentUser); return world.currentUser;
}

Given('I setup an API request', function(this: World) {
    this.requestBody = {enableGravatar: false};
    this.initialEmails = getEmailCount();
});
When('I submit the API request to the {string} endpoint', async function(this: World, endpoint: string) {
    this.result = await postToEndpoint(endpoint, this.requestBody);
});
When('I set the {string} to {string}', function(this: World, field: string, value: string) {
    this.requestBody[field] = value;
});
When('I set valid account details', function(this: World) {
    validDetails(this.requestBody);
});

async function existingUser(world: World, needsActivation: boolean) {
    validDetails(world.requestBody);
    const registration = await postToEndpoint('account/register', world.requestBody);
    assert.equal(registration.success, true);
    const user = await fetchUser(world.requestBody.username);
    if(!needsActivation) {
        await getUsers().update({username: user.username}, {$set: {activationToken: undefined}});
    }
    world.requestBody = {token: world.requestBody.token, id: String(user._id)};
    world.currentUser = user;
}
When('I set the id to an existing user not expecting validation', async function(this: World) {
    await existingUser(this, false);
});
When('I set the id to an existing user', async function(this: World) {
    await existingUser(this, true);
});
When('I set the token to expired', async function(this: World) {
    const user = currentUser(this);
    await getUsers().update({username: user.username}, {$set: {activationTokenExpiry: moment().subtract(1, 'day').format('YYYYMMDD-HH:mm:ss')}});
    this.requestBody.token = user.activationToken;
});
When('I set the token to the correct token', function(this: World) {
    const token = currentUser(this).activationToken;
    assert.equal(typeof token, 'string');
    this.requestBody.token = token;
});
Then('I should get a {string} failure response', function(this: World, message: string) {
    assert.equal(result(this).success, false);
    assert.equal(result(this).message, message);
});
Then('I should get a success message and an account is registered', async function(this: World) {
    assert.equal(result(this).success, true);
    const user = await fetchUser(this.requestBody.username);
    assert.equal(user.username, this.requestBody.username);
    assert.equal(user.email, this.requestBody.email);
    assert.equal(user.verified, false);
    assert.equal(typeof user.activationToken, 'string');
    assert.equal(typeof user.activationTokenExpiry, 'string');
    assert.equal(getEmailCount(), this.initialEmails + 1);
});
Then('The user should be activated', async function(this: World) {
    assert.equal(result(this).success, true);
    const user = await fetchUser(currentUser(this).username);
    assert.ok(user.activationToken === undefined || user.activationToken === null);
    assert.equal(user.verified, true);
});
