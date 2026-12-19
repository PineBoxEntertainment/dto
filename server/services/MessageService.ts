import type { IMonkManager } from 'monk';
import { getCollection } from './collection.js';
import type { LobbyMessageData, MessageData, MotdWrite } from '../types/services.js';
import type { DatabaseId } from '../types/user.js';
import { EventEmitter } from 'node:events';
import logger = require('../log.js');

class MessageService extends EventEmitter<{ messageDeleted: [DatabaseId] }> {
    private messages;

    constructor(db: IMonkManager) {
        super();

        this.messages = getCollection<MessageData>(db, 'messages');
    }

    addMessage(message: LobbyMessageData) {
        return this.messages.insert(message)
            .catch((err: unknown) => {
                logger.error('Unable to insert message', err);
                throw new Error('Unable to insert message');
            });
    }

    getLastMessages() {
        return this.messages.find({ type: { $ne: 'motd' } }, { limit: 100, sort: { time: -1 } })
            .then(messages => messages.filter((message): message is typeof message & LobbyMessageData =>
                typeof message.message === 'string' && !!message.user));
    }

    removeMessage(messageId: DatabaseId) {
        return this.messages.remove({ _id: messageId }).then(() => {
            this.emit('messageDeleted', messageId);
        });
    }

    getMotdMessage() {
        return this.messages.find({ type: 'motd' });
    }

    setMotdMessage(message: MotdWrite) {
        return this.messages.findOneAndUpdate({ type: 'motd' },
            {
                '$set': {
                    message: message.message,
                    user: message.user,
                    time: message.time,
                    motdType: message.motdType
                }
            },
            { upsert: true, returnOriginal: false });
    }
}

export = MessageService;
