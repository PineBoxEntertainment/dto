import ArrayHelpers = require('../Array.js');
import {fragmentRecord} from './types/chat.js';
import BaseCard = require('./basecard.js');
import Spectator = require('./spectator.js');

class Message {
    format: string;
    args: unknown;
    static fragment(format: string, ...args: unknown[]) {
        if(args.length === 1 && !format.includes('{0}')) {
            return new Message({ format, args: args[0] });
        }

        return new Message({ format, args });
    }

    static format(format: string, ...args: unknown[]) {
        return this.fragment(format, ...args).flatten();
    }

    constructor({ format, args }: {format: string; args: unknown}) {
        this.format = format;
        this.args = args;
    }

    flatten(): unknown[] {
        const messageFragments = this.format.split(/(\{\w+\})/);
        const returnedFraments: unknown[] = [];

        for(const fragment of messageFragments) {
            const argMatch = fragment.match(/\{(\w+)\}/);
            if(argMatch) {
                if(this.args === null || this.args === undefined) {
                    throw new TypeError('Missing message arguments');
                }
                const arg: unknown = Reflect.get(Object(this.args), argMatch[1]);
                if(arg || arg === 0) {
                    returnedFraments.push(this.formatArg(arg));
                }
            } else if(fragment) {
                returnedFraments.push(fragment);
            }
        }

        return ArrayHelpers.flatten<unknown>(returnedFraments);
    }

    formatArg(arg: unknown): unknown {
        if(Array.isArray(arg)) {
            return this.formatArray(arg);
        } else if(arg instanceof BaseCard) {
            return { code: arg.code, title: arg.title, type: arg.getType(), argType: 'card', uuid: arg.uuid };
        } else if(arg instanceof Spectator) {
            return { name: arg.user.username, argType: 'nonAvatarPlayer' };
        } else if(arg instanceof Message) {
            return arg.flatten();
        } else if(fragmentRecord(arg)?.title === 'Town Square') {
            return fragmentRecord(arg)?.title;
        }

        return arg;
    }

    formatArray(arg: unknown[]): unknown[] | string {
        if(arg.length === 0) {
            return '';
        }

        const result = [this.formatArg(arg[0])];
        for(let i = 1; i < arg.length; ++i) {
            result.push(i === arg.length - 1 ? ', and ' : ', ');
            result.push(this.formatArg(arg[i]));
        }
        return result;
    }
}

export = Message;
