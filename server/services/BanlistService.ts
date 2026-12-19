import type { IMonkManager } from 'monk';
import { getCollection } from './collection.js';
import type { BanlistData } from '../types/services.js';
import logger = require('../log.js');

class BanlistService {
    private banlist;

    constructor(db: IMonkManager) {
        this.banlist = getCollection<BanlistData>(db, 'banlist');
    }

    async getBanList() {
        return this.banlist.find({})
            .then(banlist => {
                return banlist;
            })
            .catch((err: unknown) => {
                logger.error('Error fetching banlist', err);

                throw new Error('Error occured fetching banlist');
            });
    }

    async getEntryByIp(ip: string): Promise<BanlistData | undefined> {
        return this.banlist.find({ ip: ip })
            .then(banlist => {
                return banlist[0];
            })
            .catch((err: unknown) => {
                logger.error('Error fetching banlist', err);

                throw new Error('Error occured fetching banlist');
            });
    }

    async addBanlistEntry(entry: BanlistData) {
        return this.banlist.insert(entry)
            .then(() => {
                return entry;
            })
            .catch((err: unknown) => {
                logger.error('Error adding banlist entry', err, entry);

                throw new Error('Error occured adding banlist entry');
            });
    }
}

export = BanlistService;
