import GameChat = require('../../server/game/gamechat');

describe('Chat message wire boundary', function() {
    it('returns the original storage and native dates after validating fragments', function() {
        const chat = new GameChat();
        chat.addChatMessage('{0} {1}', {name: 'Alice', user: {role: 'admin'}}, 'Hello');
        chat.addAlert('info', 'Round {0}', 1);
        expect(chat.getWireMessages() === chat.messages).toBe(true);
        expect(chat.getWireMessages()[0].date instanceof Date).toBe(true);
    });

    it('rejects arbitrary fragment objects before they reach the lobby socket', function() {
        const chat = new GameChat();
        chat.addMessage('{0}', {unexpected: true});
        expect(() => chat.getWireMessages()).toThrowError(TypeError, 'Invalid outgoing chat message fragments');
    });
});
