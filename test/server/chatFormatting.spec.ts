import Message = require('../../server/game/Message');
import GameChat = require('../../server/game/gamechat');
import Spectator = require('../../server/game/spectator');
import AnonymousSpectator = require('../../server/game/anonymousspectator');
import Formatter = require('../../server/game/PlainTextGameChatFormatter');

describe('Chat fragments and spectator state', function() {
    it('formats named arguments, nested messages, zero values, and omitted falsy values', function() {
        const nested = Message.fragment('inner {0}', 3);
        expect(Message.format('{named}/{zero}/{missing}/{empty}/{nested}', {named: 'name', zero: 0, missing: false, empty: '', nested}))
            .toEqual(['name', '/', 0, '/', '/', '/', 'inner ', 3]);
    });

    it('retains list punctuation, empty lists, and Town Square fragments', function() {
        expect(Message.format('{0}', ['A', 'B', 'C'])).toEqual(['A', ', ', 'B', ', and ', 'C']);
        expect(Message.format('{0}', [])).toEqual(['']);
        expect(Message.format('{0}', {title: 'Town Square'})).toEqual(['Town Square']);
    });

    it('retains unrecognized objects for downstream formatting', function() {
        const object = {toString: () => 'custom text'};
        const chat = new GameChat();
        chat.addMessage('Object: {0}', object);
        const message = chat.messages[0].message;
        if(!Array.isArray(message)) {
            throw new Error('Expected chat fragments');
        }
        expect(message[1]).toBe(object);
        expect(new Formatter(chat).format()).toMatch(/Object: custom text$/);
    });

    it('retains the spectator message shape and the role field that is currently unset', function() {
        const spectator = new Spectator('id', {username: 'Alice', role: 'admin'});
        const chat = new GameChat();
        chat.addMessage('{0}', spectator);
        expect(chat.messages[0].message).toEqual([{name: 'Alice', argType: 'nonAvatarPlayer', role: undefined}]);
        expect(Message.format('{0}', spectator)).toEqual([{name: 'Alice', argType: 'nonAvatarPlayer'}]);
    });

    it('compares spectator IDs while retaining nullable comparison results', function() {
        const spectator = new Spectator('id', {username: 'Alice'});
        expect(spectator.equals({id: 'id'})).toBe(true);
        expect(spectator.equals({id: 'other'})).toBe(false);
        expect(spectator.equals(null)).toBeNull();
        expect(spectator.equals(undefined)).toBeUndefined();
        expect(spectator.isSpectator()).toBe(true);
        expect(spectator.isAutomaton()).toBe(false);
    });

    it('retains anonymous spectator prompt state', function() {
        const spectator = new AnonymousSpectator();
        expect(spectator.name).toBe('Anonymous');
        expect(spectator.buttons).toEqual([]);
        expect(spectator.menuTitle).toBe('Spectator mode');
        expect(spectator.getCardSelectionState()).toEqual({});
        expect(spectator.isSpectator()).toBe(true);
    });
});
