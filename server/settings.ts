import type { DefaultedUser, UserPreferences } from './types/user.js';

const defaultSettings = {
    windowTimer: 10,
    background: 'BG1',
    cardSize: 'normal',
    showBgTexture: true
};

const defaultTimerSettings = {
    actions: true,
    abilities: false
};

function getUserWithDefaultsSet<T extends object>(user: T & UserPreferences): DefaultedUser<T>;
function getUserWithDefaultsSet(user: null): null;
function getUserWithDefaultsSet(user: undefined): undefined;
function getUserWithDefaultsSet<T extends object>(user: (T & UserPreferences) | null | undefined): DefaultedUser<T> | null | undefined;
function getUserWithDefaultsSet<T extends object>(user: (T & UserPreferences) | null | undefined): DefaultedUser<T> | null | undefined {
    if(!user) {
        return user;
    }

    user.settings = Object.assign({}, defaultSettings, user.settings);
    user.settings.timerSettings = Object.assign({}, defaultTimerSettings, user.settings.timerSettings);
    user.permissions = Object.assign({}, user.permissions);
    if(!user.blockList) {
        user.blockList = [];
    }

    // These fields have just been populated above, on the original object.
    return user as DefaultedUser<T>;
}

export = { getUserWithDefaultsSet };
