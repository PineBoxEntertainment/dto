import Spectator = require('./spectator.js');
import {fragmentRecord} from './types/chat.js';
import type {ChatParticipant, ChatEntry} from './types/chat.js';
import Message = require('./Message.js');
import {chatMessageContent} from '../communication/validation.js';
import type {ChatMessageDto} from '../types/protocol.js';

class GameChat {
    messages: ChatEntry[];
    constructor() {
        this.messages = [];
    }

    getWireMessages() {
        const validMessages = (messages: ChatEntry[]): messages is (Omit<ChatMessageDto, 'date'> & {date: Date})[] =>
            messages.every(entry => chatMessageContent(entry.message));
        if(!validMessages(this.messages)) {
            throw new TypeError('Invalid outgoing chat message fragments');
        }
        return this.messages;
    }

    addChatMessage(format: string, player: ChatParticipant, message: unknown) {
        const args = [
            { name: player.name, argType: 'player', role: player.user && player.user.role },
            message
        ];
        const formattedMessage = this.formatMessage(format, args);

        this.messages.push({ date: new Date(), message: formattedMessage });
    }

    getFormattedMessage(message: string, ...args: unknown[]) {
        const argList = args.map(arg => {
            if(arg instanceof Spectator) {
                return { name: arg.name, argType: 'nonAvatarPlayer', role: arg.role };
            } else if(fragmentRecord(arg)?.name && fragmentRecord(arg)?.argType === 'player') {
                return { name: fragmentRecord(arg)?.name, argType: fragmentRecord(arg)?.argType, role: fragmentRecord(arg)?.role };
            }

            return arg;
        });

        return this.formatMessage(message, argList);
    }

    addMessage(message: string, ...args: unknown[]) {
        const formattedMessage = this.getFormattedMessage(message, ...args);

        this.messages.push({ date: new Date(), message: formattedMessage });
    }

    addAlert(type: string, message: string, ...args: unknown[]) {
        const formattedMessage = this.getFormattedMessage(message, ...args);

        this.messages.push({ date: new Date(), message: { alert: { type: type, message: formattedMessage } } });
    }

    formatMessage(format: unknown, args: unknown[]) {
        if(!format || typeof (format) !== 'string') {
            return '';
        }

        return Message.format(format, ...args);
    }
}

export = GameChat;
