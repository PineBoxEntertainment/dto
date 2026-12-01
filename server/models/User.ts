import Settings = require('../settings.js');
import type { UserData, UserDetails, UserFullDetails, UserRole, UserSummary, UserWireDetails } from '../types/user.js';
import crypto = require('node:crypto');

const DefaultEmailHash = crypto.createHash('md5').update('noreply@doomtown.online').digest('hex');
class User {
    private userData: UserData;

    constructor(userData: UserData) {
        this.userData = userData;
    }

    get _id() {
        return this.userData._id;
    }

    get disabled() {
        return this.userData.disabled;
    }

    get username() {
        return this.userData.username;
    }

    get tokens() {
        return this.userData.tokens;
    }

    get activationToken() {
        return this.userData.activationToken;
    }

    get activationTokenExpiry() {
        return this.userData.activationTokenExpiry;
    }

    get resetToken() {
        return this.userData.resetToken;
    }

    get tokenExpires() {
        return this.userData.tokenExpires;
    }

    get blockList() {
        return this.userData.blockList || [];
    }

    set blockList(value: string[]) {
        this.userData.blockList = value;
    }

    get password() {
        return this.userData.password;
    }

    get permissions() {
        return this.userData.permissions || [];
    }

    get email() {
        return this.userData.email;
    }

    get enableGravatar() {
        return this.userData.enableGravatar;
    }

    get verified() {
        return this.userData.verified;
    }

    get registered() {
        return this.userData.registered;
    }

    get isAdmin() {
        return this.userData.permissions && this.userData.permissions.isAdmin;
    }

    get isContributor() {
        return this.userData.permissions && this.userData.permissions.isContributor;
    }

    get isSupporter() {
        return this.userData.permissions && this.userData.permissions.isSupporter;
    }

    get role(): UserRole {
        if(this.isAdmin) {
            return 'admin';
        }

        if(this.isContributor) {
            return 'contributor';
        }

        if(this.isSupporter) {
            return 'supporter';
        }

        return 'user';
    }

    block(otherUser: Pick<UserData, 'username'>) {
        this.userData.blockList = this.userData.blockList || [];
        this.userData.blockList.push(otherUser.username.toLowerCase());
    }

    hasUserBlocked(otherUser: Pick<UserData, 'username'>) {
        return this.blockList.includes(otherUser.username.toLowerCase());
    }

    getAvatarLink() {
        const emailHash = this.enableGravatar ? crypto.createHash('md5').update(this.email).digest('hex') : DefaultEmailHash;
        return `https://www.gravatar.com/avatar/${emailHash}?d=identicon`;
    }

    getFullDetails(): UserFullDetails {
        const user = Object.assign({}, this.userData);

        delete user.password;

        const defaultedUser = Settings.getUserWithDefaultsSet(user);
        return Object.assign(defaultedUser, { avatarLink: this.getAvatarLink() });
    }

    getWireSafeDetails(): UserWireDetails {
        const user = {
            _id: this.userData._id,
            username: this.userData.username,
            email: this.userData.email,
            settings: this.userData.settings,
            permissions: this.userData.permissions,
            verified: this.userData.verified,
            enableGravatar: this.userData.enableGravatar,
            avatarLink: this.getAvatarLink(),
            discord: {}
        };

        return Settings.getUserWithDefaultsSet(user);
    }

    getShortSummary(): UserSummary {
        return {
            username: this.username,
            name: this.username,
            role: this.role
        };
    }

    getDetails(): UserDetails {
        const user = Object.assign({}, this.userData);

        delete user.password;
        delete user.tokens;

        const defaultedUser = Settings.getUserWithDefaultsSet(user);
        return Object.assign(defaultedUser, { role: this.role, avatarLink: this.getAvatarLink() });
    }
}

export = User;
