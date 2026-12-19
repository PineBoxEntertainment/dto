import User = require('../../../server/models/User.js');
import crypto = require('node:crypto');
import type { UserData } from '../../../server/types/user.js';

describe('User model compatibility', () => {
    function data(overrides: Partial<UserData> = {}): UserData {
        return { username: 'Player', email: 'player@example.com', ...overrides };
    }

    it('keeps missing permission flags undefined and prioritizes roles', () => {
        const user = new User(data());
        expect(user.isAdmin).toBeUndefined();
        expect(Array.isArray(user.permissions)).toBe(true);
        expect(Object.keys(user.permissions)).toEqual([]);
        expect(user.role).toBe('user');
        expect(new User(data({ permissions: { isSupporter: true } })).role).toBe('supporter');
        expect(new User(data({ permissions: { isContributor: true, isSupporter: true } })).role).toBe('contributor');
        expect(new User(data({ permissions: { isAdmin: true, isContributor: true } })).role).toBe('admin');
    });

    it('preserves null permission flags and legacy permission arrays', () => {
        expect(new User(data({ permissions: null })).isAdmin).toBeNull();
        const user = new User(data({ permissions: ['legacy-permission'] }));
        expect(Array.isArray(user.permissions)).toBe(true);
        expect(Object.values(user.permissions)).toEqual(['legacy-permission']);
        expect(Object.entries(user.getDetails().permissions)).toEqual([['0', 'legacy-permission']]);
    });

    it('mutates the backing block list and compares usernames without case', () => {
        const backing = data();
        const user = new User(backing);
        user.block({ username: 'OtherPlayer' });
        expect(backing.blockList).toEqual(['otherplayer']);
        expect(user.hasUserBlocked({ username: 'OTHERPLAYER' })).toBe(true);
        user.blockList = [];
        expect(backing.blockList).toEqual([]);
    });

    it('returns the existing default avatar unless Gravatar is enabled', () => {
        const hash = (email: string) => crypto.createHash('md5').update(email).digest('hex');
        expect(new User(data()).getAvatarLink()).toBe(`https://www.gravatar.com/avatar/${hash('noreply@doomtown.online')}?d=identicon`);
        expect(new User(data({ enableGravatar: true })).getAvatarLink()).toBe(`https://www.gravatar.com/avatar/${hash('player@example.com')}?d=identicon`);
    });

    it('omits secrets from wire details and applies defaults without mutating the record', () => {
        const backing = data({ password: 'secret', tokens: [], activationToken: 'activation', resetToken: 'reset' });
        const wire = new User(backing).getWireSafeDetails();
        expect(Object.keys(wire)).not.toContain('password');
        expect(Object.keys(wire)).not.toContain('tokens');
        expect(Object.keys(wire)).not.toContain('activationToken');
        expect(Object.keys(wire)).not.toContain('resetToken');
        expect(wire.settings.timerSettings).toEqual({ actions: true, abilities: false });
        expect(wire.discord).toEqual({});
        expect(wire.blockList).toEqual([]);
        expect(backing.settings).toBeUndefined();
        expect(backing.permissions).toBeUndefined();
        expect(backing.password).toBe('secret');
    });

    it('keeps refresh tokens only in full details and removes the password from both views', () => {
        const backing = data({ password: 'secret', tokens: [], permissions: { isSupporter: true } });
        const user = new User(backing);
        expect(user.getFullDetails().tokens).toBe(backing.tokens);
        expect(Object.keys(user.getFullDetails())).not.toContain('password');
        expect(Object.keys(user.getDetails())).not.toContain('password');
        expect(Object.keys(user.getDetails())).not.toContain('tokens');
        expect(user.getDetails().role).toBe('supporter');
        expect(user.getShortSummary()).toEqual({ username: 'Player', name: 'Player', role: 'supporter' });
    });
});
