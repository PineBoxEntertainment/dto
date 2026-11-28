import {defined} from '../helpers/assertions.js';
import {spyObject} from '../helpers/spies.js';
import Handler = require('../../server/game/GameActions/HandlerGameActionWrapper');
import Choose = require('../../server/game/GameActions/ChooseGameAction');

describe('Executable action composition', function() {
    it('defers the handler and preserves context identity and a void event handler result', function() {
        const context = {value: 2};
        const handler = jasmine.createSpy('handler').and.returnValue('ignored');
        const event = new Handler({handler}).createEvent(context);
        expect(handler).not.toHaveBeenCalled();
        expect(defined(event.handler)(event)).toBeUndefined();
        expect(handler).toHaveBeenCalledWith(context);
        expect(handler.calls.count()).toBe(1);
    });

    it('executes a single choice with the original context without requiring a prompt source', function() {
        const context = {game: {queueStep: jasmine.createSpy('queueStep')}, player: {}};
        const handler = jasmine.createSpy('choice');
        new Choose({Only: handler}).createEvent(context).executeHandler();
        expect(handler).toHaveBeenCalledWith(context);
    });

    it('queues multiple choices and runs only the selected callback', function() {
        const game = spyObject('game', ['queueStep']);
        const context = {game, player: {}, source: {title: 'source'}};
        const first = jasmine.createSpy('first');
        const second = jasmine.createSpy('second');
        const choice = new Choose({First: first, Second: second});
        choice.createEvent(context).executeHandler();
        expect(first).not.toHaveBeenCalled();
        expect(second).not.toHaveBeenCalled();
        const prompt = game.queueStep.calls.mostRecent().args[0];
        expect(prompt.context).toBe(context);
        prompt.chooseAbilityChoice(context.player, 'Second');
        expect(second).toHaveBeenCalledWith(context);
        expect(first).not.toHaveBeenCalled();
    });

    it('does not allow a choice with no options', function() {
        expect(new Choose({}).allow()).toBe(false);
    });
});
