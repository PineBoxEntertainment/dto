const { test: base, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const checkWireFixtures = require('../tools/check-wire-fixtures.cjs');

const test = base.extend({
    browserErrors: [async ({ page }, use, info) => {
        const errors = [];
        const diagnostics = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', message => {
            if(['warning', 'error'].includes(message.type())) {
                diagnostics.push({ type: message.type(), text: message.text() });
            }
        });
        await use(errors);
        fs.mkdirSync(info.outputDir, { recursive: true });
        const diagnosticPath = info.outputPath('browser-console.json');
        fs.writeFileSync(diagnosticPath, JSON.stringify(diagnostics, null, 2));
        await info.attach('browser-console', { contentType: 'application/json', path: diagnosticPath });
        expect(errors).toEqual([]);
    }, { auto: true }]
});

async function stubExternal(context) {
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if(url.pathname.startsWith('/img/avatar/')) {
            return route.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWTkAAAAASUVORK5CYII=', 'base64') });
        }
        return url.hostname === '127.0.0.1' ? route.continue() : route.fulfill({ body: '', contentType: 'text/plain' });
    });
}
test.beforeEach(async ({ context }) => stubExternal(context));

async function login(page, username = 'client_e2e') {
    await page.goto('/login');
    await page.getByLabel('Username', { exact: true }).fill(username);
    await page.getByLabel('Password', { exact: true }).fill(process.env.TOWNSQUARE_E2E_PASSWORD);
    await page.getByRole('button', { name: 'Log In', exact: true }).click();
    await expect(page.locator('.navbar')).toContainText(username);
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

test('profile save, session listing and block-list changes work with the running server', async ({ page }) => {
    await login(page);
    await page.goto('/profile');
    const email = page.getByLabel('Email Address', { exact: true });
    await expect(email).toHaveValue('client_e2e@example.invalid');
    await email.fill('updated-client@example.invalid');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Profile saved successfully.', { exact: false })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Email Address', { exact: true })).toHaveValue('updated-client@example.invalid');
    await page.goto('/security');
    await expect(page.getByText('Active Sessions', { exact: true })).toBeVisible();
    await expect(page.locator('tbody tr').first()).toBeVisible();
    await page.goto('/blocklist');
    await page.getByLabel('Username', { exact: true }).fill('blocked_e2e');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const blocked = page.getByRole('row').filter({ hasText: 'blocked_e2e' });
    await expect(blocked).toBeVisible();
    await blocked.getByRole('link').click();
    await expect(blocked).toHaveCount(0);
});

test('protected administration routes reject a user without permissions', async ({ page }) => {
    await login(page);
    for(const route of ['/news', '/users', '/nodes', '/banlist', '/events', '/events/add']) {
        await page.goto(route);
        await expect(page.getByText('Sorry, you are not authorised to view that page.', { exact: true })).toBeVisible();
    }
});

test('Discord chat fills the space to the bottom of the window', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.route('**/api/account/login', async route => {
        const response = await route.fetch();
        const json = await response.json();
        json.user.discord = { server: '123', channel: '456' };
        await route.fulfill({ response, json });
    });
    await login(page);
    const discord = page.getByTitle('Discord chat embed');
    for(const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(viewport);
        await expect(discord).toBeVisible();
        await expect.poll(async () => {
            const box = await discord.boundingBox();
            return Boolean(box && box.height >= 160 && box.y + box.height >= viewport.height - 1);
        }).toBe(true);
    }
    await page.getByRole('button', { name: 'Lobby', exact: true }).click();
    await expect(discord).toHaveCount(0);
    await expect(page.getByPlaceholder('Enter a message...', { exact: true })).toBeVisible();
});

test('deck import, rename and deletion preserve the saved deck identity', async ({ page }) => {
    await login(page);
    const catalogue = await (await page.request.get('/api/cards')).json();
    const card = Object.values(catalogue.cards).find(card => card.type_code === 'dude' && card.pack_code);
    await page.getByRole('link', { name: 'Decks', exact: true }).click();
    await page.getByRole('link', { name: 'New Deck', exact: true }).click();
    await page.getByLabel('Deck Name', { exact: true }).fill('Migration imported deck');
    await page.getByLabel('Cards', { exact: true }).fill(`1 ${card.title} (${card.pack_code})\n2 ${card.title} (${card.pack_code})`);
    await page.getByRole('combobox', { name: 'Card', exact: true }).fill(card.title);
    await page.locator('.rbt-menu').getByRole('option').first().click();
    await page.getByRole('button', { name: 'Add card', exact: true }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).first().click();
    let row = page.locator('.deck-row').filter({ hasText: 'Migration imported deck' });
    await expect(row).toBeVisible();
    await row.click();
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(page.getByLabel('Deck Name', { exact: true })).toHaveValue('Migration imported deck');
    const editURL = page.url();
    await page.getByLabel('Deck Name', { exact: true }).fill('Migration renamed deck');
    await page.getByRole('button', { name: 'Save', exact: true }).first().click();
    row = page.locator('.deck-row').filter({ hasText: 'Migration renamed deck' });
    await expect(row).toHaveCount(1);
    await expect(page.locator('.deck-row').filter({ hasText: 'Migration imported deck' })).toHaveCount(0);
    await row.click();
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(page).toHaveURL(editURL);
    await page.getByRole('button', { name: 'Cancel', exact: true }).first().click();
    await expect(page.locator('.deck-row').filter({ hasText: 'Migration renamed deck' })).toBeVisible();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm', exact: true }).click();
    await expect(page.locator('.deck-row').filter({ hasText: 'Migration renamed deck' })).toHaveCount(0);
});

test('lobby chat and password-protected joining work for two local users', async ({ page, browser }) => {
    await login(page);
    const message = page.getByPlaceholder('Enter a message...', { exact: true });
    await message.fill('Migration lobby chat');
    await message.press('Enter');
    const history = page.locator('.lobby-messages');
    await expect(history).toContainText('Migration lobby chat');
    expect((await history.boundingBox())?.height).toBeGreaterThan(0);
    await page.getByRole('link', { name: 'Play', exact: true }).click();
    await page.getByRole('button', { name: 'New Game', exact: true }).click();
    await page.getByPlaceholder('Game Name').fill('Migration password game');
    await page.locator('#pendingGameModal').getByLabel('Password', { exact: true }).fill('local-game-secret');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    const guestContext = await browser.newContext();
    await stubExternal(guestContext);
    const guest = await guestContext.newPage();
    const errors = [];
    guest.on('pageerror', error => errors.push(error.message));
    try {
        await guest.goto(new URL('/login', page.url()).href);
        await guest.getByLabel('Username', { exact: true }).fill('probe_e2e');
        await guest.getByLabel('Password', { exact: true }).fill(process.env.TOWNSQUARE_E2E_PASSWORD);
        await guest.getByRole('button', { name: 'Log In', exact: true }).click();
        await expect(guest.locator('.navbar')).toContainText('probe_e2e');
        await guest.getByRole('link', { name: 'Play', exact: true }).click();
        await guest.locator('.game-row').filter({ hasText: 'Migration password game' }).getByRole('button', { name: 'Join', exact: true }).click();
        await guest.getByLabel('Enter the password', { exact: true }).fill('incorrect');
        await guest.locator('#pendingGameModal').getByRole('button', { name: 'Join', exact: true }).click();
        await expect(guest.locator('#pendingGameModal .alert')).toBeVisible();
        await guest.getByLabel('Enter the password', { exact: true }).fill('local-game-secret');
        await guest.locator('#pendingGameModal').getByRole('button', { name: 'Join', exact: true }).click();
        await expect(guest.locator('#pendingGameModal .player-row')).toHaveCount(2);
        await guest.locator('#pendingGameModal').getByRole('button', { name: 'Leave', exact: true }).click();
        await page.locator('#pendingGameModal').getByRole('button', { name: 'Leave', exact: true }).click();
        expect(errors).toEqual([]);
    } finally {
        await guestContext.close();
    }
});

test('administrator can inspect users/nodes and create, edit and delete an event', async ({ page }) => {
    await login(page, 'probe_e2e');
    await page.goto('/nodes');
    await expect(page.getByRole('cell', { name: 'node1', exact: true })).toBeVisible();
    await page.goto('/users');
    await page.getByLabel('Search for a user', { exact: true }).fill('client_e2e');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByText('client_e2e - User details', { exact: true })).toBeVisible();
    await page.goto('/events/add');
    await page.getByLabel('Event Name', { exact: true }).fill('Migration browser event');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    let row = page.getByRole('row').filter({ hasText: 'Migration browser event' });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveCount(1);
    await expect(page.getByLabel('Event Name', { exact: true })).toHaveValue('Migration browser event');
    await page.getByLabel('Event Name', { exact: true }).fill('Migration edited event');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    row = page.getByRole('row').filter({ hasText: 'Migration edited event' });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(row).toHaveCount(0);
});

test('development refresh updates a component without reloading or replacing lobby connections', async ({ page }) => {
    test.skip(process.env.TOWNSQUARE_E2E_CLIENT_MODE === 'production', 'React Refresh applies only to the development build');
    const active = new Set();
    page.on('websocket', socket => {
        active.add(socket); socket.on('close', () => active.delete(socket));
    });
    await login(page);
    await page.goto('/about');
    await expect(page.getByRole('heading', { name: 'What is this?', exact: true })).toBeVisible();
    await expect(page.getByTitle('Lobby is connected', { exact: true })).toBeVisible();
    await page.evaluate(() => {
        window.refreshSentinel = 'preserved';
    });
    const sockets = [...active];
    const file = path.join(__dirname, '../pages/About.tsx');
    const original = fs.readFileSync(file, 'utf8');
    try {
        fs.writeFileSync(file, original.replace('What is this?', 'Refresh test heading'));
        await expect(page.getByRole('heading', { name: 'Refresh test heading', exact: true })).toBeVisible({ timeout: 20000 });
        expect(await page.evaluate(() => window.refreshSentinel)).toBe('preserved');
        expect([...active]).toEqual(sockets);
        await expect(page.locator('.navbar')).toContainText('client_e2e');
    } finally {
        fs.writeFileSync(file, original);
        await expect(page.getByRole('heading', { name: 'What is this?', exact: true })).toBeVisible({ timeout: 20000 });
    }
});

test('deck chooser separates the player action and reserves room for scrolling', async ({ page }) => {
    await page.route(url => url.pathname === '/api/decks', async route => {
        const response = await route.fetch();
        const body = await response.json();
        const decks = Array.from({ length: 18 }, (_, index) => ({ ...body.decks[0],
            name: 'Scrolling test deck ' + (index + 1) + ' with a long but readable deck name' }));
        await route.fulfill({ response, json: { ...body, decks } });
    });
    await login(page);
    await page.getByRole('link', { name: 'Play', exact: true }).click();
    await page.getByRole('button', { name: 'New Game', exact: true }).click();
    await page.getByPlaceholder('Game Name').fill('Deck chooser layout test');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    const player = page.locator('.player-row').first();
    const name = await player.locator(':scope > span').first().boundingBox();
    const action = page.getByText('Select deck...', { exact: true });
    const actionBox = await action.boundingBox();
    expect(actionBox.x - name.x - name.width).toBeGreaterThanOrEqual(8);
    await action.click();
    const modal = page.locator('#decks-modal');
    await expect(modal).toBeVisible();
    await expect(modal.locator('.deck-list-popup').first().locator('.deck-row')).toHaveCount(18);
    const dialog = await modal.locator('.modal-dialog').boundingBox();
    expect(dialog.width).toBeGreaterThanOrEqual(850);
    const layout = await modal.locator('.modal-body').evaluate(body => {
        const right = body.getBoundingClientRect().left + body.clientLeft + body.clientWidth;
        const row = body.querySelector('.deck-row');
        return { scrollable: body.scrollHeight > body.clientHeight,
            horizontalOverflow: body.scrollWidth > body.clientWidth,
            rowGap: right - row.getBoundingClientRect().right,
            dateGap: right - row.querySelector('.deck-date').getBoundingClientRect().right,
            labelGap: right - row.querySelector('.deck-name > .label').getBoundingClientRect().right };
    });
    expect(layout.scrollable).toBe(true);
    expect(layout.horizontalOverflow).toBe(false);
    expect(layout.rowGap).toBeGreaterThanOrEqual(20);
    expect(layout.dateGap).toBeGreaterThanOrEqual(8);
    expect(layout.labelGap).toBeGreaterThanOrEqual(8);
    const last = modal.locator('.deck-list-popup').first().locator('.deck-row').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeVisible();
    await modal.locator('.modal-body').evaluate(body => {
        body.scrollTop = 0;
    });
    await page.screenshot({ path: test.info().outputPath('deck-chooser-wide.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    const narrow = await modal.locator('.modal-dialog').boundingBox();
    expect(narrow.x).toBeGreaterThanOrEqual(10);
    expect(narrow.x + narrow.width).toBeLessThanOrEqual(380);
    expect(await modal.locator('.modal-body').evaluate(body => body.scrollWidth > body.clientWidth)).toBe(false);
    await modal.getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('button', { name: 'Leave', exact: true }).click();
    await expect(page.getByRole('button', { name: 'New Game', exact: true })).toBeVisible();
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
    // Game settings use the real wire protocol, including the numeric timeout.
    await page.getByRole('button', {name:/Settings$/}).click();
    const settings = page.locator('#settings-modal');
    await expect(settings).toBeVisible();
    const timeout = settings.getByRole('slider');
    await timeout.press('Home');
    await expect.poll(() => packets.filter(([event,game]) => event === 'gamestate' && game.started).at(-1)?.[1].players.client_e2e.timerSettings.windowTimer).toBe(0);
    await expect(timeout).toHaveValue('0');
    await timeout.press('ArrowRight');
    await expect.poll(() => packets.filter(([event,game]) => event === 'gamestate' && game.started).at(-1)?.[1].players.client_e2e.timerSettings.windowTimer).toBe(1);
    await settings.getByRole('button', {name:'Close', exact:true}).click();
    const beforeStat = packets.filter(([event,game]) => event === 'gamestate' && game.started).at(-1)[1].players.client_e2e.stats.ghostrock;
    await page.locator('.player-stats-row:not(.other-side) .btn-stat').last().click();
    await expect.poll(() => packets.filter(([event,game]) => event === 'gamestate' && game.started).at(-1)?.[1].players.client_e2e.stats.ghostrock).toBe(beforeStat + 1);

    const draw = page.locator('[data-drop-source="draw deck"]').first();
    const drawHand = page.locator('[data-drop-source="draw hand"]').first();
    const discard = page.locator('[data-drop-source="discard pile"]').first();
    async function visiblePoint(locator) {
        return locator.evaluate(node => {
            const rect = node.getBoundingClientRect();
            for(const fx of [0.5, 0.15, 0.85]) {
                for(const fy of [0.5, 0.15, 0.85]) {
                    const x = rect.x + rect.width * fx, y = rect.y + rect.height * fy;
                    const hit = document.elementFromPoint(x, y);
                    if(hit && node.contains(hit)) {
                        return { x, y };
                    }
                }
            }
            throw new Error('Drag target has no unobscured test point');
        });
    }
    async function mouseDrag(source, target, allowed) {
        const from = await source.boundingBox();
        const to = await visiblePoint(target);
        await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
        await page.mouse.down();
        expect(await page.evaluate(() => window.getSelection()?.isCollapsed ?? true)).toBe(true);
        await page.mouse.move(from.x + from.width / 2 + 12, from.y + from.height / 2 + 12, { steps: 3 });
        await page.mouse.move(to.x, to.y, { steps: 10 });
        await test.info().attach('drag-geometry', { contentType: 'application/json', body: JSON.stringify({ from, to,
            hit: await page.evaluate(point => document.elementsFromPoint(point.x, point.y).map(node => ({ tag: node.tagName, cls: node.className })), { x: to.x, y: to.y }) }) });
        if(allowed) {
            await expect(target.locator(':scope > .overlay')).toHaveClass(/drop-ok/);
        } else {
            await expect(target.locator(':scope > .overlay')).not.toHaveClass(/drop-ok/);
        }
        expect(await page.evaluate(() => window.getSelection()?.isCollapsed ?? true)).toBe(true);
        await page.mouse.up();
        expect(await page.evaluate(() => window.getSelection()?.isCollapsed ?? true)).toBe(true);
    }
    const top = draw.locator('[data-card-uuid]').first();
    await page.locator('.menu-pane').evaluate(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
    });
    expect(await page.evaluate(() => window.getSelection().isCollapsed)).toBe(false);
    const movedID = await top.getAttribute('data-card-uuid');
    await mouseDrag(top, drawHand, true);
    await expect(drawHand.locator(`[data-card-uuid="${movedID}"]`)).toBeVisible();
    await mouseDrag(drawHand.locator(`[data-card-uuid="${movedID}"]`), draw, false);
    await expect(drawHand.locator(`[data-card-uuid="${movedID}"]`)).toBeVisible();

    // Send actual touch input through Chromium's input dispatcher and the touch backend.
    const touch = await page.context().newCDPSession(page);
    await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    try {
        const from = await top.boundingBox();
        const to = await visiblePoint(discard);
        const touchID = await top.getAttribute('data-card-uuid');
        const start = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...start, id: 1 }] });
        for(let step = 1; step <= 10; step++) {
            await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 1,
                x: start.x + (to.x - start.x) * step / 10,
                y: start.y + (to.y - start.y) * step / 10 }] });
        }
        await expect(discard.locator(':scope > .overlay')).toHaveClass(/drop-ok/);
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await expect(discard.locator(`[data-card-uuid="${touchID}"]`)).toBeVisible();
        expect(await page.evaluate(() => window.getSelection()?.isCollapsed ?? true)).toBe(true);
    } finally {
        await touch.send('Emulation.setTouchEmulationEnabled', { enabled: false });
        await touch.detach();
    }
    await discard.locator('.card-pile').click();
    const popup = page.locator('.popup').filter({ hasText: 'Discard' }).first();
    await expect(popup).toBeVisible();
    const handle = popup.locator('.panel-title').first();
    const box = await handle.boundingBox();
    await page.mouse.move(box.x + 20, box.y + 10);
    await page.mouse.down();
    await page.mouse.move(350, 220, { steps: 10 });
    await page.mouse.up();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('discard pile-bottom'))).not.toBeNull();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('discard pile-bottom')));
    await popup.locator('.close-button').click();
    await discard.locator('.card-pile').click();
    await expect(popup).toBeVisible();
    const restored = await popup.boundingBox();
    expect(Math.abs(restored.x - saved.left)).toBeLessThan(2);
    expect(Math.abs(restored.y - saved.top)).toBeLessThan(2);
    await popup.locator('.close-button').click();

    const chat = page.getByPlaceholder('Chat...', { exact: true });
    await chat.fill('/dr');
    await expect(page.locator('.rbt-menu').getByRole('option').filter({ hasText: 'Draws x cards from your deck' })).toBeVisible();
    await chat.press('Escape');
    await chat.fill('React checkpoint chat');
    await chat.press('Enter');
    await expect(page.locator('.gamechat .messages')).toContainText('React checkpoint chat');
    await expect(chat).toHaveValue('');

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

function observeGameStates(page) {
    const states = [];
    const receive = body => {
        for(const frame of body.split('\x1e')) {
            if(frame.startsWith('42[')) {
                const [event,game] = JSON.parse(frame.slice(2));if(event === 'gamestate' && game?.started) {
                    states.push(game);
                }
            }
        }
    };
    page.on('websocket',socket=>socket.on('framereceived',event=>receive(String(event.payload))));
    page.on('response',response=>{
        if(new URL(response.url()).pathname.endsWith('/socket.io/')) {
            response.text().then(receive).catch(()=>{});
        }
    });
    return states;
}
async function chooseTestDeck(page, name = 'Browser test deck') {
    await page.getByText('Select deck...', {exact:true}).first().click();
    await page.locator('#decks-modal .deck-row').filter({hasText:name}).click();
    await expect(page.locator('.player-row .deck-selection').filter({hasText:name})).toBeVisible();
    await expect(page.locator('#decks-modal')).not.toBeVisible();
}
async function leaveBoard(page) {
    await page.getByRole('link', {name:'Leave Game',exact:true}).click();
    const confirm = page.getByRole('button', {name:'OK',exact:true});
    if(await confirm.isVisible()) {
        await confirm.click();
    }
    await expect(page.getByRole('button', {name:'New Game',exact:true})).toBeEnabled();
}

test('Town Square matches the longer street with a six-dude minimum and grows for crowded rows', async ({page}) => {
    await page.goto('/play');
    await expect(page.getByRole('button', {name:'New Game',exact:true})).toBeDisabled();
    const sizes = await page.evaluate(() => {
        const cards = count => '<div class="card-wrapper"><div class="card vertical"></div></div>'.repeat(count);
        const location = count => `<div class="drop-target"><div class="location-wrapper" style="width:100%">
            <div class="card-row"></div><div class="card-row">${cards(count)}</div></div></div>`;
        const street = (count, side) => `<div class="player-street ${side}"><div><div class="in-town">
            ${location(0)}${location(count)}${location(0)}</div></div></div>`;
        const fixture = document.createElement('div');
        fixture.className = 'board-middle';
        fixture.style.cssText = 'display:block;position:fixed;top:0;left:0;visibility:hidden';
        document.body.append(fixture);
        function measure(ourDudes, otherDudes, squareDudes, viewportWidth = 1200) {
            fixture.innerHTML = `<div class="play-area" style="width:${viewportWidth}px;height:600px">
                ${street(otherDudes, 'other-side')}
                <div class="townsquare-container"><div class="drop-target"><div class="townsquare-wrapper">
                <div class="card-row">${cards(squareDudes)}</div><div class="townsquare-content">Town Square</div>
                <div class="card-row"></div></div></div></div>
                ${street(ourDudes, 'our-side')}</div>`;
            const width = selector => fixture.querySelector(selector).getBoundingClientRect().width;
            return {square:width('.townsquare-container'), wrapper:width('.townsquare-wrapper'),
                ours:width('.player-street.our-side'), theirs:width('.player-street.other-side'),
                row:width('.townsquare-wrapper > .card-row'), scroll:fixture.querySelector('.play-area').scrollWidth};
        }
        try {
            return {empty:measure(0,0,0), six:measure(6,0,0), ours:measure(8,0,0), theirs:measure(0,9,0),
                crowded:measure(0,0,15), narrowStreet:measure(12,0,0,450), narrowSquare:measure(0,0,16,450)};
        } finally {
            fixture.remove();
        }
    });
    expect(sizes.empty.square).toBe(sizes.six.ours);
    expect(sizes.six.square).toBe(sizes.empty.square);
    expect(sizes.ours.square).toBe(sizes.ours.ours);
    expect(sizes.theirs.square).toBe(sizes.theirs.theirs);
    expect(sizes.ours.square).toBeGreaterThan(sizes.empty.square);
    expect(sizes.crowded.wrapper).toBe(sizes.crowded.row);
    expect(sizes.crowded.square).toBeGreaterThan(sizes.empty.square);
    expect(sizes.narrowStreet.square).toBe(sizes.narrowStreet.ours);
    expect(sizes.narrowStreet.scroll).toBe(sizes.narrowStreet.square);
    expect(sizes.narrowSquare.wrapper).toBe(sizes.narrowSquare.row);
    expect(sizes.narrowSquare.scroll).toBe(sizes.narrowSquare.square);
});

test('Harry Town Square control, Totems, ties, and reconnects reach both seats and spectators', async ({page,browser}) => {
    test.setTimeout(120000);
    const opponentContext = await browser.newContext(), spectatorContext = await browser.newContext();
    await stubExternal(opponentContext); await stubExternal(spectatorContext);
    const opponent = await opponentContext.newPage(), spectator = await spectatorContext.newPage();
    const errors = [];
    opponent.on('pageerror', error => errors.push(error.message)); spectator.on('pageerror', error => errors.push(error.message));
    const states = observeGameStates(page);
    const prompt = browserPage => browserPage.locator('.inset-pane');
    const card = (browserPage, uuid) => browserPage.locator(`[data-card-uuid="${uuid}"]`).first();
    async function chat(browserPage, command) {
        const input = browserPage.getByPlaceholder('Chat...', {exact:true});
        await input.fill(command); await input.press('Enter');
    }
    async function moveToSquare(browserPage, uuid) {
        await chat(browserPage, '/move');
        await expect(prompt(browserPage)).toContainText('Select a dude to move');
        await card(browserPage, uuid).click();
        await prompt(browserPage).getByRole('button', {name:'Town Square',exact:true}).click();
    }
    try {
        await login(page); await login(opponent,'probe_e2e'); await login(spectator,'viewer_e2e');
        await page.goto('/play'); await page.getByRole('button',{name:'New Game',exact:true}).click();
        await page.getByPlaceholder('Game Name').fill('Harry control acceptance');
        await page.getByRole('button',{name:'Start',exact:true}).click();
        await chooseTestDeck(page,'Harry control test deck');
        await opponent.goto('/play');
        await opponent.locator('.game-row').filter({hasText:'Harry control acceptance'}).getByRole('button',{name:'Join',exact:true}).click();
        await chooseTestDeck(opponent,'Harry control test deck');
        await page.getByRole('button',{name:'Start',exact:true}).click();
        await expect(page.locator('.game-board')).toBeVisible(); await expect(opponent.locator('.game-board')).toBeVisible();
        await spectator.goto('/play');
        await spectator.locator('.game-row').filter({hasText:'Harry control acceptance'}).getByRole('button',{name:'Watch',exact:true}).click();
        await expect(spectator.locator('.game-board')).toBeVisible();
        for(const player of [page,opponent]) {
            await prompt(player).getByRole('button',{name:'Done',exact:true}).click();
        }
        for(let step = 0; step < 20; step++) {
            if(states.at(-1)?.players.client_e2e.phase === 'high noon') {
                break;
            }
            let clicked = false;
            for(const player of [page,opponent]) {
                for(const label of ['Ready','Pass','Done','client_e2e']) {
                    const button = prompt(player).getByRole('button',{name:label,exact:true});
                    if(await button.isVisible() && states.at(-1)?.players.client_e2e.phase !== 'high noon') {
                        await button.click(); clicked = true; break;
                    }
                }
            }
            if(!clicked) {
                await expect.poll(()=>states.at(-1)?.players.client_e2e.phase).toBe('high noon');
                break;
            }
        }
        await expect.poll(()=>states.at(-1)?.players.client_e2e.phase).toBe('high noon');
        const myCards = states.at(-1).players.client_e2e.cardPiles.cardsInPlay;
        const harry = myCards.find(card=>card.code === '26023'), shaman = myCards.find(card=>card.code === '09022');
        const otherHarry = states.at(-1).players.probe_e2e.cardPiles.cardsInPlay.find(card=>card.code === '26023');
        const townSquare = page.locator('.townsquare-wrapper');
        const initialSquareWidth = (await townSquare.boundingBox()).width;
        await moveToSquare(page,harry.uuid); await moveToSquare(page,shaman.uuid);
        for(const viewer of [page,opponent,spectator]) {
            await expect(viewer.locator('.townsquare-status')).toContainText('Controlled by client_e2e');
            await expect(viewer.locator('.townsquare-control')).toHaveText('1');
            await expect(viewer.locator('.townsquare-control img')).toHaveAttribute('alt', 'CP');
        }
        await expect(page.locator('.townsquare-wrapper')).toHaveClass(/townsquare-controlled-friendly/);
        await expect(opponent.locator('.townsquare-wrapper')).toHaveClass(/townsquare-controlled-opposing/);
        await expect(spectator.locator('.townsquare-wrapper')).toHaveClass(/townsquare-controlled-neutral/);
        // Manual drawing only prepares a deterministic hand; planting uses the normal shopping play.
        for(let draw = 0; draw < 10 && !states.at(-1).players.client_e2e.cardPiles.hand.some(card=>card.code === '09033'); draw++) {
            const count = states.at(-1).players.client_e2e.cardPiles.hand.length;
            await chat(page,'/draw 3');
            await expect.poll(()=>states.at(-1).players.client_e2e.cardPiles.hand.length).toBeGreaterThan(count);
        }
        const trail = states.at(-1).players.client_e2e.cardPiles.hand.find(card=>card.code === '09033');
        expect(trail).toBeDefined();
        if(await prompt(opponent).getByRole('button',{name:'Pass',exact:true}).isVisible()) {
            await prompt(opponent).getByRole('button',{name:'Pass',exact:true}).click();
        }
        // Hands overlap: use the exposed left edge instead of a covered card centre.
        await card(page,trail.uuid).locator('.card').first().click({position:{x:4,y:20}});
        await card(page,trail.uuid).locator('.menu-item').filter({hasText:"Shoppin' play"}).click();
        await prompt(page).getByRole('button',{name:'Town Square',exact:true}).click();
        for(const viewer of [page,opponent,spectator]) {
            await expect(viewer.locator(`.townsquare-attachments [data-card-uuid="${trail.uuid}"]`)).toBeVisible();
        }
        await page.screenshot({path:test.info().outputPath('harry-controlled.png'),fullPage:true});
        await moveToSquare(opponent,otherHarry.uuid);
        await expect(page.locator('.townsquare-status')).toContainText('Uncontrolled');
        await expect(page.locator('.townsquare-control')).toHaveText('1');
        expect((await townSquare.boundingBox()).width).toBeGreaterThanOrEqual(initialSquareWidth - 1);
        for(const [owner, uuid] of [[page,harry.uuid],[opponent,otherHarry.uuid]]) {
            await chat(owner,'/blank trait');
            await expect(prompt(owner)).toContainText('Select a card');
            await card(owner,uuid).click();
        }
        for(const viewer of [page,opponent,spectator]) {
            await expect(viewer.locator('.townsquare-control')).toHaveCount(0);
            await expect(viewer.locator(`.townsquare-attachments [data-card-uuid="${trail.uuid}"]`)).toBeVisible();
        }
        await spectator.reload();
        await spectator.locator('.game-row').filter({hasText:'Harry control acceptance'}).getByRole('button',{name:'Watch',exact:true}).click();
        await expect(spectator.locator(`.townsquare-attachments [data-card-uuid="${trail.uuid}"]`)).toBeVisible();
        await page.setViewportSize({width:760,height:900});
        await expect(page.locator('.townsquare-status')).toBeVisible();
        const geometry = await page.locator('.townsquare-status').evaluate(node => ({width:node.getBoundingClientRect().width,
            parent:node.parentElement.getBoundingClientRect().width}));
        expect(geometry.width).toBeLessThanOrEqual(geometry.parent);
        await page.screenshot({path:test.info().outputPath('harry-uncontrolled-narrow.png'),fullPage:true});
        expect(checkWireFixtures({running:states.at(-1)})).toEqual(['running']);
        expect(errors).toEqual([]);
        await page.setViewportSize({width:1280,height:900});
        await leaveBoard(spectator); await leaveBoard(opponent); await leaveBoard(page);
    } finally {
        await opponentContext.close(); await spectatorContext.close();
    }
});
test('two players and a spectator preserve private hands and player-only controls', async ({page,browser}) => {
    const opponentContext = await browser.newContext(), spectatorContext = await browser.newContext();
    await stubExternal(opponentContext);await stubExternal(spectatorContext);
    const opponent = await opponentContext.newPage(), spectator = await spectatorContext.newPage();
    const errors = [];opponent.on('pageerror',e=>errors.push(e.message));spectator.on('pageerror',e=>errors.push(e.message));
    const views = [page,opponent,spectator].map(observeGameStates);
    try {
        await login(page); await login(opponent,'probe_e2e'); await login(spectator,'viewer_e2e');
        await page.goto('/play');await page.getByRole('button',{name:'New Game',exact:true}).click();
        await page.getByPlaceholder('Game Name').fill('Private hands acceptance');await page.getByRole('button',{name:'Start',exact:true}).click();
        await chooseTestDeck(page);await opponent.goto('/play');
        await opponent.locator('.game-row').filter({hasText:'Private hands acceptance'}).getByRole('button',{name:'Join',exact:true}).click();
        await chooseTestDeck(opponent);await page.getByRole('button',{name:'Start',exact:true}).click();
        await expect(page.locator('.game-board')).toBeVisible();await expect(opponent.locator('.game-board')).toBeVisible();
        await spectator.goto('/play');await spectator.locator('.game-row').filter({hasText:'Private hands acceptance'}).getByRole('button',{name:'Watch',exact:true}).click();
        await expect(spectator.locator('.game-board')).toBeVisible();
        for(const player of [page,opponent]) {
            const mine = player.locator('.player-home-row.our-side .panel.hand .card-image');
            const theirs = player.locator('.player-home-row').first().locator('.panel.hand .card-image');
            await expect(mine).toHaveCount(5);await expect(theirs).toHaveCount(5);
            for(const img of await theirs.all()) {
                await expect(img).toHaveAttribute('src','/img/cards/cardback.jpg');
            }
            expect(await mine.first().getAttribute('src')).not.toContain('cardback');
            await expect(player.getByRole('button',{name:/Settings$/})).toHaveCount(1);
        }
        await expect(spectator.getByRole('button',{name:/Settings$/})).toHaveCount(0);
        await expect(spectator.getByRole('link',{name:'Concede',exact:true})).toHaveCount(0);
        for(const img of await spectator.locator('.panel.hand .card-image').all()) {
            await expect(img).toHaveAttribute('src','/img/cards/cardback.jpg');
        }
        for(const states of views) {
            await expect.poll(()=>states.length).toBeGreaterThan(0);expect(checkWireFixtures({running:states.at(-1)})).toEqual(['running']);
        }
        // Choose the setup prompt through the migrated command adapter for both players.
        for(const player of [page,opponent]) {
            await player.locator('.inset-pane').getByRole('button',{name:'Done',exact:true}).click();
        }
        await expect(page.locator('.inset-pane .phase-indicator')).not.toContainText('setup phase');
        await leaveBoard(spectator);await leaveBoard(opponent);await leaveBoard(page);
        expect(errors).toEqual([]);
    } finally {
        await opponentContext.close();await spectatorContext.close();
    }
});
test('solo game renders the automaton and starts through both deck selections', async ({page}) => {
    const states = observeGameStates(page);
    await login(page);await page.goto('/play');await page.getByRole('button',{name:'New Game',exact:true}).click();
    await page.getByPlaceholder('Game Name').fill('Solo acceptance');await page.getByRole('radio',{name:'Solo',exact:true}).check();
    await page.getByRole('button',{name:'Start',exact:true}).click();await chooseTestDeck(page);
    await page.getByText('Select deck...', {exact:true}).click();
    await expect(page.locator('#decks-modal')).toBeVisible();
    await page.locator('#decks-modal .deck-row').filter({hasText:'Law Dogs Weird West Edition Gunfighter'}).click();
    await page.getByRole('button',{name:'Start',exact:true}).click();await expect(page.locator('.game-board')).toBeVisible();
    await expect(page.locator('.player-home-row').first().locator('.player-avatar')).not.toContainText('Noone');
    await expect.poll(()=>states.length).toBeGreaterThan(0);
    const bot = Object.values(states.at(-1).players).find(player=>player.user.isAutomaton);
    expect(bot).toBeDefined();
    expect(bot.cardPiles.drawDeck.length).toBeGreaterThan(0);
    await expect(page.locator('.player-home-row').first().locator('.panel.hand .card-image')).toHaveCount(bot.cardPiles.hand.length);
    await expect(page.locator('.player-home-row').first().locator('.card-pile.draw .panel-header')).toHaveText('Draw (' + bot.numDrawCards + ')');
    await expect(page.locator('#otherstreet [data-card-uuid="' + bot.outfit.uuid + '"] .card-image')).toHaveAttribute('src','/img/cards/' + bot.outfit.code + '.jpg');
    await expect(page.getByRole('button',{name:/Settings$/})).toHaveCount(1);
    await expect.poll(()=>states.length).toBeGreaterThan(0);expect(checkWireFixtures({running:states.at(-1)})).toEqual(['running']);
    await page.locator('.inset-pane').getByRole('button',{name:'Done',exact:true}).click();
    await expect(page.locator('.inset-pane .phase-indicator')).not.toContainText('setup phase');
    await leaveBoard(page);
});
