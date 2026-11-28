import type { IMonkManager } from 'monk';
import { getCollection } from './collection.js';
import type { FindOptions } from 'monk';
import type { NewsData } from '../types/services.js';
import type { DatabaseId } from '../types/user.js';
import logger = require('../log.js');

class NewsService {
    private news;

    constructor(db: IMonkManager) {
        this.news = getCollection<NewsData>(db, 'news');
    }

    getRecentNewsItems(options: { limit?: string }) {
        const params: FindOptions<NewsData> = {};

        params.sort = { datePublished: -1 };
        if(options.limit) {
            params.limit = parseInt(options.limit);
        }

        return this.news.find({}, params);
    }

    addNews(news: NewsData) {
        return this.news.insert(news)
            .then(result => {
                return result;
            })
            .catch((err: unknown) => {
                logger.error('Error adding news item', err);

                throw new Error('Error occured adding news item');
            });
    }

    editNews(id: DatabaseId, text: string) {
        return this.news.update({ _id: id }, { '$set': { text: text } })
            .then(() => {
                return true;
            })
            .catch((err: unknown) => {
                logger.error('Error saving news item', err);

                throw new Error('Error occured saving news item');
            });
    }

    deleteNews(id: DatabaseId) {
        return this.news.remove({_id: id})
            .then(() => {
                return true;
            })
            .catch((err: unknown) => {
                logger.error('Error deleting news item', err, id);

                throw new Error('Error occured deleting news item');
            });
    }
}

export = NewsService;
