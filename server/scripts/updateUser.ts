import monk from 'monk';
import bcrypt = require('bcrypt');
import config = require('../config.js');
import {getCollection} from '../services/collection.js';
import type {StoredUserData} from '../types/user.js';

async function main([action, username]: string[]) {
    if(!username || !['-a', '-u'].includes(action)) {
        throw new Error('Usage: updateUser <-a|-u> USERNAME');
    }
    const db = monk(config.dbPath || 'mongodb://127.0.0.1:27017/townsquare');
    try {
        const users = getCollection<StoredUserData>(db, 'users');
        if(action === '-a') {
            const password = process.env.DTO_NEW_USER_PASSWORD;
            if(!password) {
                throw new Error('Set DTO_NEW_USER_PASSWORD for the new account');
            }
            if(await users.findOne({username})) {
                throw new Error('User already exists');
            }
            await users.insert({ username, email: 'dummy@email.com', verified: true, registered: new Date(),
                registerIp: '127.0.0.1', enableGravatar: false, password: await bcrypt.hash(password, 10) });
        } else {
            if(!await users.findOne({username})) {
                throw new Error('Unknown user');
            }
            await users.update({username}, {$set: {permissions: {
                isAdmin: true, canEditNews: true, canManageUsers: true, canManagePermissions: true,
                canManageGames: true, canManageMotd: true, canManageNodes: true, canManageBanlist: true,
                canModerateChat: true, canManageEvents: true, isSupporter: true, isContributor: true
            }}});
        }
    } finally {
        await db.close();
    }
}
if(require.main === module) {
    main(process.argv.slice(2)).catch((error: unknown) => {
        console.error(error); process.exitCode = 1;
    });
}
