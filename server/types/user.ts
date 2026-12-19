import type { ObjectId } from 'mongodb';

export type DatabaseId = string | ObjectId;
export type UserRole = 'admin' | 'contributor' | 'supporter' | 'user';

export interface UserPermissions {
    isAdmin?: boolean;
    isContributor?: boolean;
    isSupporter?: boolean;
    canManageGames?: boolean;
    canManageNodes?: boolean;
    canManageMotd?: boolean;
    canManageBanlist?: boolean;
    canManageEvents?: boolean;
    canModerateChat?: boolean;
    canEditNews?: boolean;
    canManageUsers?: boolean;
    canManagePermissions?: boolean;
}

// Older records and the model's fallback use arrays rather than permission maps.
export type LegacyPermissions = readonly string[] & UserPermissions;

export interface TimerSettings {
    actions?: boolean;
    abilities?: boolean;
    shootoutAbilities?: boolean;
    windowTimer?: number;
}

export interface UserSettings {
    windowTimer?: number;
    background?: string;
    cardSize?: string;
    showBgTexture?: boolean;
    timerSettings?: TimerSettings | null;
}

export interface UserPreferences {
    settings?: UserSettings | null;
    permissions?: UserPermissions | LegacyPermissions | null;
    blockList?: string[] | null;
}

export interface DefaultedUserSettings extends UserSettings {
    windowTimer: number;
    background: string;
    cardSize: string;
    showBgTexture: boolean;
    timerSettings: TimerSettings & { actions: boolean; abilities: boolean };
}

export type DefaultedUser<T> = Omit<T, 'settings' | 'permissions' | 'blockList'> & {
    settings: DefaultedUserSettings;
    permissions: UserPermissions;
    blockList: string[];
};

export interface RefreshToken {
    _id: DatabaseId;
    token: string;
    exp: Date | string;
    ip?: string;
    lastUsed?: Date | string;
}

export interface UserData extends UserPreferences {
    _id?: DatabaseId;
    username: string;
    email: string;
    password?: string;
    disabled?: boolean | null;
    tokens?: RefreshToken[];
    activationToken?: string | null;
    activationTokenExpiry?: string;
    activationExpiry?: string | null;
    resetToken?: string | null;
    tokenExpires?: string | null;
    enableGravatar?: boolean | null;
    verified?: boolean | null;
    registered?: Date | string | number;
    registerIp?: string;
    discord?: { server?: string; channel?: string };
}

// Historical MongoDB records contain string-valued flags. Keep these storage
// formats separate from the booleans used at runtime.
export type StoredUserPermissions = { [Key in keyof UserPermissions]?: boolean | 'true' | 'false' };
export type StoredUserData = Omit<UserData, 'permissions' | 'enableGravatar'> & {
    permissions?: StoredUserPermissions | LegacyPermissions | null;
    enableGravatar?: UserData['enableGravatar'] | '' | 'true' | 'false';
};

export type UserFullDetails = DefaultedUser<Omit<UserData, 'password'>> & { avatarLink: string };
export type UserDetails = DefaultedUser<Omit<UserData, 'password' | 'tokens'>> & { role: UserRole; avatarLink: string };
export type UserWireDetails = DefaultedUser<Pick<UserData,
    '_id' | 'username' | 'email' | 'settings' | 'permissions' | 'verified' | 'enableGravatar' | 'discord'
>> & { avatarLink: string; discord: { server?: string; channel?: string } };
export interface UserSummary { username: string; name: string; role: UserRole }
