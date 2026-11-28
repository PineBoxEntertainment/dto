const { test: base, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const checkWireFixtures = require('../tools/check-wire-fixtures.cjs');

const test = base.extend({
    browserErrors: [async ({ page }, use) => {
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await use(errors);
        expect(errors).toEqual([]);
    }, { auto: true }]
});

test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        return url.hostname === '127.0.0.1' ? route.continue() : route.fulfill({ body: '', contentType: 'text/plain' });
    });
});

async function login(page) {
    await page.goto('/login');
    await page.getByLabel('Username', { exact: true }).fill('client_e2e');
    await page.getByLabel('Password', { exact: true }).fill(process.env.TOWNSQUARE_E2E_PASSWORD);
    await page.getByRole('button', { name: 'Log In', exact: true }).click();
    await expect(page.locator('.navbar')).toContainText('client_e2e');
}

test('anonymous lobby loads with current metadata and disabled game creation', async ({ page }) => {
    await page.goto('/play');
    await expect(page).toHaveTitle('Doomtown Online - Play Doomtown in your browser');
    await expect(page.getByRole('button', { name: 'New Game', exact: true })).toBeDisabled();
    await expect(page.getByText('No games are currently in progress.')).toBeVisible();
    await expect(page.getByText('Your client version is out of date', { exact: false })).toHaveCount(0);
});

test('registration rejects missing and invalid fields locally', async ({ page }) => {
    await page.goto('/register');
    await page.getByRole('button', { name: 'Register', exact: true }).click();
    await expect(page.locator('[data-valmsg-for="username"]')).toHaveText('You must specify a username');
    await page.getByLabel('Username', { exact: true }).fill('Inv@l!d');
    await page.getByLabel('Email Address', { exact: true }).fill('plainaddress');
    await page.getByLabel('Password', { exact: true }).fill('short');
    await page.getByRole('button', { name: 'Register', exact: true }).click();
    await expect(page.locator('[data-valmsg-for="username"]')).toContainText('Usernames must only use');
    await expect(page.locator('[data-valmsg-for="email"]')).toHaveText('Please enter a valid email address');
    await expect(page.locator('[data-valmsg-for="password"]')).toHaveText('Password must be at least 6 characters');
});

test('login rejects an incorrect password without leaving the login page', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Username', { exact: true }).fill('client_e2e');
    await page.getByLabel('Password', { exact: true }).fill('incorrect-test-password');
    await page.getByRole('button', { name: 'Log In', exact: true }).click();
    await expect(page.getByText('Invalid username/password', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
});

test('login, navigation and browser history keep the session', async ({ page }) => {
    await login(page);
    await page.getByRole('link', { name: 'Decks', exact: true }).click();
    await expect(page.locator('.deck-row').filter({ hasText: 'Browser test deck' })).toBeVisible();
    await page.getByRole('link', { name: 'Play', exact: true }).click();
    await expect(page.getByRole('button', { name: 'New Game', exact: true })).toBeEnabled();
    await page.goBack();
    await expect(page).toHaveURL(/\/decks$/);
    await expect(page.locator('.deck-row').filter({ hasText: 'Browser test deck' })).toBeVisible();
});

test('logout clears stored credentials and reconnects an anonymous lobby', async ({ page }) => {
    await login(page);
    await page.getByRole('button', { name: 'client_e2e', exact: true }).click();
    await page.getByRole('link', { name: 'Logout', exact: true }).click();
    await expect(page.getByText('You were successfully logged out, redirecting you shortly.', { exact: true })).toBeVisible();
    await expect(page.getByTitle('Lobby is connected', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => [localStorage.getItem('token'), localStorage.getItem('refreshToken')])).toEqual([null, null]);
    await page.getByRole('link', { name: 'Play', exact: true }).click();
    await expect(page.getByRole('button', { name: 'New Game', exact: true })).toBeDisabled();
});

test('deck selection starts a real game through lobby and game sockets', async ({ page }) => {
    const api = {};
    const packets = [];
    const pendingResponses = [];
    function receive(body) {
        for(const frame of body.split('\x1e')) {
            if(frame.startsWith('42[')) {
                packets.push(JSON.parse(frame.slice(2)));
            }
        }
    }
    page.on('response', response => {
        const url = new URL(response.url());
        if(url.pathname.endsWith('/socket.io/')) {
            pendingResponses.push(response.text().then(receive).catch(() => {}));
        } else if(url.pathname.startsWith('/api/')) {
            pendingResponses.push(response.json().then(body => {
                api[url.pathname] = body;
            }).catch(() => {}));
        }
    });
    page.on('websocket', socket => {
        socket.on('framereceived', event => receive(String(event.payload)));
    });
    await login(page);
    await page.getByRole('link', { name: 'Play', exact: true }).click();
    await page.getByRole('button', { name: 'New Game', exact: true }).click();
    await page.getByPlaceholder('Game Name').fill('Browser migration game');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.getByText('Select deck...', { exact: true }).click();
    await page.locator('#decks-modal .deck-row').filter({ hasText: 'Browser test deck' }).click();
    const start = page.getByRole('button', { name: 'Start', exact: true });
    await expect(start).toBeEnabled();
    await start.click();
    await expect(page.locator('.inset-pane .menu-pane')).toBeVisible();
    await expect(page.getByTitle('Game server is connected', { exact: true })).toBeVisible();
    await expect.poll(() => packets.some(([event, value]) => event === 'gamestate' && value.started)).toBe(true);
    await expect(page.getByText('Waiting for lobby server...', { exact: true })).toHaveCount(0);
    await Promise.all(pendingResponses);
    const states = packets.filter(([event]) => event === 'gamestate').map(([, value]) => value);
    const handoff = packets.find(([event]) => event === 'handoff')?.[1];
    expect(handoff).toBeDefined();
    const firstCard = Object.entries(api['/api/cards'].cards)[0];
    const loginResponse = api['/api/account/login'];
    const fixtures = {
        cards: { success: true, cards: Object.fromEntries([firstCard]) },
        packs: api['/api/packs'], decks: api['/api/decks'], restrictedList: api['/api/restricted-list'],
        login: { ...loginResponse, token: 'fixture-token', refreshToken: { ...loginResponse.refreshToken, token: 'fixture-token' } },
        pending: states.find(state => !state.started), running: states.find(state => state.started),
        handoff: { ...handoff, authToken: 'fixture-token' }
    };
    fs.mkdirSync(test.info().outputDir, { recursive: true });
    fs.writeFileSync(path.join(test.info().outputDir, 'wire-fixtures.json'), JSON.stringify(fixtures, null, 2));
    expect(checkWireFixtures(fixtures)).toHaveLength(8);

    // Exercise Socket.IO's real Manager lifecycle with both owned connections.
    await page.context().setOffline(true);
    await expect(page.getByTitle('Game server is connected', { exact: true })).toHaveCount(0);
    await page.context().setOffline(false);
    await expect(page.getByTitle('Game server is connected', { exact: true })).toBeVisible();
    await expect(page.getByTitle('Lobby is connected', { exact: true })).toBeVisible();
    await expect(page.locator('.inset-pane .menu-pane')).toBeVisible();
    await page.getByRole('link', { name: 'Leave Game', exact: true }).click();
    await expect(page.getByRole('button', { name: 'New Game', exact: true })).toBeEnabled();
    await expect(page.getByTitle('Game server is not needed at this time', { exact: true })).toBeVisible();
});
