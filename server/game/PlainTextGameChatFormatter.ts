import moment = require('moment');
import {fragmentRecord} from './types/chat.js';
import type {ChatEntry} from './types/chat.js';

const HeaderDivider = '='.repeat(20);

class PlainTextGameChatFormatter {
    gameChat: {messages: ChatEntry[]};
    constructor(gameChat: {messages: ChatEntry[]}) {
        this.gameChat = gameChat;
    }

    get messages() {
        return this.gameChat.messages;
    }

    format() {
        return this.messages.map(messageProps => this.formatMessage(messageProps)).join('\n');
    }

    formatMessage(messageProps: ChatEntry) {
        return `${moment(messageProps.date).format('YYYY-MM-DD HH:mm:ss')} ${this.formatMessageFragment(messageProps.message)}`;
    }

    formatMessageFragment(messageProps: unknown): string {
        if(messageProps === null || messageProps === undefined) {
            throw new TypeError('Missing message fragments');
        }
        let result = '';
        for(const [key, fragment] of Object.entries(Object(messageProps))) {
            if(fragment === null || fragment === undefined) {
                continue;
            }

            const fields = fragmentRecord(fragment);
            if(key === 'alert') {
                if(!fields) {
                    throw new TypeError('Invalid alert fragment');
                }
                const message = this.formatMessageFragment(fields?.message);

                switch(fields?.type) {
                    case 'endofround':
                    case 'phasestart':
                    case 'startofround':
                        result += `${HeaderDivider} ${message} ${HeaderDivider}`;
                        break;
                    case 'success':
                    case 'info':
                    case 'danger':
                    case 'warning':
                        result += `${String(fields.type).toUpperCase()} ${message}`;
                        break;
                    default:
                        result += message;
                        break;
                }
            } else if(fields?.message) {
                result += this.formatMessageFragment(fields.message);
            } else if(fields?.argType === 'card') {
                result += fields?.title;
            } else if(fields?.name && fields.argType === 'player') {
                result += `${fields.name}:`;
            } else if(fields?.argType === 'nonAvatarPlayer') {
                result += fields.name;
            } else {
                result += String(fragment);
            }
        }

        return result;
    }
}

export = PlainTextGameChatFormatter;
