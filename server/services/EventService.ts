import type { IMonkManager } from 'monk';
import { getCollection } from './collection.js';
import type { EventData } from '../types/cards.js';
import type { EventDocument, EventWrite, EventUpdate } from '../types/services.js';
import type { DatabaseId } from '../types/user.js';
import logger = require('../log.js');

class EventService {
    private events;

    constructor(db: IMonkManager) {
        this.events = getCollection<EventDocument>(db, 'events');
    }

    async getEvents(): Promise<EventData[]> {
        return this.events.find({})
            .then(event => {
                return event;
            })
            .catch((err: unknown) => {
                logger.error('Error fetching events', err);

                throw new Error('Error occured fetching events');
            });
    }

    async getEventById(id: DatabaseId): Promise<EventData | null> {
        return this.events.findOne({ _id: id });
    }

    async create(entry: EventWrite): Promise<EventDocument> {
        return this.events.insert(entry)
            .then(() => {
                return entry;
            })
            .catch((err: unknown) => {
                logger.error('Error adding event', err, entry);

                throw new Error('Error occured adding event');
            });
    }

    async update(event: EventUpdate) {
        const { id, ...properties } = event;

        return this.events.update({ _id: id }, { '$set': properties })
            .catch((err: unknown) => {
                logger.error('Unable to update event', err);
                throw new Error('Unable to update event');
            });
    }

    async delete(id: DatabaseId) {
        return this.events.remove({ _id: id });
    }
}

export = EventService;
