import Settings = require('../../server/settings.js');

describe('User setting defaults', () => {
    it('preserves null and undefined inputs', () => {
        expect(Settings.getUserWithDefaultsSet(null)).toBeNull();
        expect(Settings.getUserWithDefaultsSet(undefined)).toBeUndefined();
    });

    it('populates defaults in place and retains unrelated user fields', () => {
        const user = { username: 'Player' };
        const result = Settings.getUserWithDefaultsSet(user);
        expect(Object.is(result, user)).toBe(true);
        expect(result.username).toBe('Player');
        expect(result.settings).toEqual({
            windowTimer: 10, background: 'BG1', cardSize: 'normal', showBgTexture: true,
            timerSettings: { actions: true, abilities: false }
        });
        expect(result.permissions).toEqual({});
        expect(result.blockList).toEqual([]);
    });

    it('preserves explicit zero/false settings and merges nested timer defaults', () => {
        const blockList = ['blocked'];
        const result = Settings.getUserWithDefaultsSet({
            settings: { windowTimer: 0, showBgTexture: false, timerSettings: { actions: false, shootoutAbilities: true } },
            permissions: { isAdmin: false }, blockList
        });
        expect(result.settings.windowTimer).toBe(0);
        expect(result.settings.showBgTexture).toBe(false);
        expect(result.settings.timerSettings).toEqual({ actions: false, abilities: false, shootoutAbilities: true });
        expect(result.permissions.isAdmin).toBe(false);
        expect(result.blockList).toBe(blockList);
    });

    it('accepts legacy null settings and permission maps', () => {
        const result = Settings.getUserWithDefaultsSet({ settings: null, permissions: null, blockList: null });
        expect(result.settings.timerSettings.actions).toBe(true);
        expect(result.permissions).toEqual({});
        expect(result.blockList).toEqual([]);
    });
});
