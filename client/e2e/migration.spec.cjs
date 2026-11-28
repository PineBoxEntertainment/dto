const { test: base, expect } = require('@playwright/test');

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

test('deck selection starts a real game through lobby and game sockets', async ({ page }) => {
    await login(page);
    await page.getByRole('link', { name: 'Play', exact: true }).click();
    await page.getByRole('button', { name: 'New Game', exact: true }).click();
    await page.getByPlaceholder('Game Name').fill('Browser migration game');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.getByText('Select deck...', { exact: true }).click();
    await page.locator('#decks-modal .deck-row').filter({ hasText: 'Browser test deck' }).click();
    const start = page.getByRole('button', { name: 'Start', exact: true });
    await expect(start).toBeEnabled();
    const frames = [];
    // Socket.IO can deliver the first state over polling before upgrading to WS.
    page.on('response', response => {
        if(new URL(response.url()).pathname === '/node1/socket.io/') {
            response.text().then(body => frames.push(body)).catch(() => {});
        }
    });
    page.on('websocket', socket => {
        if(socket.url().includes('/node1/socket.io/')) {
            socket.on('framereceived', event => frames.push(String(event.payload)));
        }
    });
    await start.click();
    await expect(page.locator('.inset-pane .menu-pane')).toBeVisible();
    await expect(page.getByTitle('Game server is connected', { exact: true })).toBeVisible();
    await expect.poll(() => frames.some(frame => frame.includes('"gamestate"'))).toBe(true);
    await expect(page.getByText('Waiting for lobby server...', { exact: true })).toHaveCount(0);
});
