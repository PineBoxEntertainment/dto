import GameChat = require('../../server/game/gamechat.js');
import Message = require('../../server/game/Message.js');
import Spectator = require('../../server/game/spectator.js');
import Formatter = require('../../server/game/PlainTextGameChatFormatter.js');
import type {ChatMessageDto} from '../../server/types/protocol.js';

const chat = new GameChat();
chat.addMessage('Round {0}', 1);
const entries: (Omit<ChatMessageDto, 'date'> & {date: Date})[] = chat.getWireMessages();
const text: string = new Formatter(chat).format();
const fragments: unknown[] = Message.format('{named}', {named: 'Alice'});
void [entries, text, fragments];
new Spectator('id', {username: 'Alice'});
// @ts-expect-error Spectators require a username.
new Spectator('id', {name: 'Alice'});
// @ts-expect-error Chat formats must be strings.
chat.addMessage(42);
