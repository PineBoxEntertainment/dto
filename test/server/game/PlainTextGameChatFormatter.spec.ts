import {player} from '../../helpers/fixtures.js';

import type Player = require('../../../server/game/player.js');

interface Fixture {
    chat: GameChat;
    formatter: PlainTextGameChatFormatter;
}
import PlainTextGameChatFormatter = require('../../../server/game/PlainTextGameChatFormatter');
import GameChat = require('../../../server/game/gamechat.js');
import BaseCard = require('../../../server/game/basecard');
import Spectator = require('../../../server/game/spectator');

describe('PlainTextGameChatFormatter', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.chat = new GameChat();
        this.formatter = new PlainTextGameChatFormatter(this.chat);
    });

    describe('format()', function(this: Fixture) {
        it('works for plain text messages', function(this: Fixture) {
            this.chat.addMessage('Hello world');
            expect(this.formatter.format()).toMatch(/Hello world$/);
        });

        it('works for chat messages', function(this: Fixture) {
            this.chat.addChatMessage('{0} {1}', { name: 'Player 1' }, 'good game!');
            expect(this.formatter.format()).toMatch(/Player 1: good game!$/);
        });

        it('works for status alerts', function(this: Fixture) {
            this.chat.addAlert('danger', 'Will Robinson');
            expect(this.formatter.format()).toMatch(/DANGER Will Robinson$/);
        });

        it('works for heading alerts', function(this: Fixture) {
            this.chat.addAlert('endofround', 'End of round 1');
            expect(this.formatter.format()).toMatch(/==================== End of round 1 ====================$/);
        });

        it('works for embedded cards', function(this: Fixture) {
            let card = new BaseCard(player(), { title: 'The Gunslinger comes to town' });
            this.chat.addMessage('Player 1 plays {0} from their hand', card);
            expect(this.formatter.format()).toMatch(/Player 1 plays The Gunslinger comes to town from their hand$/);
        });

        it('works for embedded players', function(this: Fixture) {
            let player = new Spectator('1', { username: 'Player 1' });
            this.chat.addMessage('{0} plays The Gunslinger comes to town from their hand', player);
            expect(this.formatter.format()).toMatch(/Player 1 plays The Gunslinger comes to town from their hand$/);
        });

        it('works for embedded arrays', function(this: Fixture) {
            this.chat.addMessage('The dude {0}', ['boots', 'cries', 'dies']);
            expect(this.formatter.format()).toMatch(/The dude boots, cries, and dies$/);
        });
    });
});
