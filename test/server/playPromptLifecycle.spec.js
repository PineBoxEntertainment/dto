const ContinuousPrompt = require('../../server/game/gamesteps/continuousplayerorderprompt.js');
const CheatingPrompt = require('../../server/game/gamesteps/gambling/cheatingresolutionprompt.js');
const AttachmentPrompt = require('../../server/game/gamesteps/attachmentprompt.js');
const JokerPrompt = require('../../server/game/gamesteps/jokerprompt.js');
const PlayActionPrompt = require('../../server/game/gamesteps/playactionprompt.js');
const DeedPrompt = require('../../server/game/gamesteps/deedstreetsideprompt.js');

describe('Play prompt migration compatibility', function() {
    beforeEach(function() {
        this.players = [{name: 'first'}, {name: 'second'}];
        this.game = jasmine.createSpyObj('game', ['promptForSelect', 'promptWithMenu',
            'promptForValue', 'promptForSuit', 'resolveAbility']);
        this.game.isSolo = () => false;
        this.game.getPlayersInFirstPlayerOrder = () => this.players;
    });

    it('rejects methods that are absent from the active buttons', function() {
        const prompt = new ContinuousPrompt(this.game, 'Act');
        prompt.secret = jasmine.createSpy('secret');
        expect(prompt.onMenuCommand(this.players[0], '', 'secret')).toBe(false);
        expect(prompt.secret).not.toHaveBeenCalled();
        expect(prompt.buttons[0].arg).toBeUndefined();
    });

    it('retains truthy custom button completion and bound invocation', function() {
        const handler = jasmine.createSpy('done').and.returnValue(true);
        const prompt = new ContinuousPrompt(this.game, 'Act', [], {onDone: handler});
        expect(prompt.onMenuCommand(this.players[0], 'chosen', 'onDone')).toBe(true);
        expect(handler).toHaveBeenCalledWith(this.players[0], 'chosen', 'onDone');
        expect(prompt.completed).toBe(true);
    });

    it('retains an undefined cheatin result for the active player', function() {
        this.players[0].getOpponent = () => ({isCheatin: () => undefined});
        const prompt = new CheatingPrompt(this.game);
        expect(prompt.activeCondition(this.players[0])).toBeUndefined();
    });

    it('refunds the original ability context when attachment selection is cancelled', function() {
        const ability = jasmine.createSpyObj('ability', ['unpayCosts']);
        const context = {ability};
        new AttachmentPrompt(this.game, this.players[0], {}, {context}).continue();
        this.game.promptForSelect.calls.mostRecent().args[1].onCancel();
        expect(ability.unpayCosts).toHaveBeenCalledWith(context);
    });

    it('forwards attachment, target, parameters, and scientist identities', function() {
        const player = this.players[0];
        const attachment = {};
        const target = {getType: () => 'dude', attachments: []};
        const parameters = {scientist: {}, playingType: 'ability'};
        const completed = jasmine.createSpy('completed');
        player.attach = jasmine.createSpy('attach').and.callFake((card, host, type, callback) => callback(card, host));
        new AttachmentPrompt(this.game, player, attachment, parameters, completed).continue();
        this.game.promptForSelect.calls.mostRecent().args[1].onSelect(player, target);
        expect(completed).toHaveBeenCalledWith(attachment, target, parameters);
        expect(player.attach.calls.mostRecent().args[4]).toBe(parameters.scientist);
    });

    it('coerces joker values and applies the pull bonus before selecting a suit', function() {
        const card = {owner: this.players[0]};
        const callback = jasmine.createSpy('pull');
        const prompt = new JokerPrompt(this.game, card, callback, 2);
        prompt.selectJokerValue(this.players[0], '7');
        expect(prompt.selectedValue).toBe(9);
        expect(this.game.promptForSuit).toHaveBeenCalled();
        prompt.selectJokerSuit(this.players[0], 'H');
        expect(callback).toHaveBeenCalledWith(card, 9, 'H');
    });

    it('resolves the selected action with the original mutable context', function() {
        const actions = [{title: 'first'}, {title: 'second'}];
        const context = {source: {title: 'card'}};
        const prompt = new PlayActionPrompt(this.game, this.players[0], actions, context);
        prompt.continue();
        expect(this.game.promptWithMenu.calls.mostRecent().args[2].activePrompt.buttons.map(button => button.arg)).toEqual([0, 1]);
        prompt.selectAction(this.players[0], 1);
        expect(context.ability).toBe(actions[1]);
        expect(this.game.resolveAbility).toHaveBeenCalledWith(actions[1], context);
    });

    it('places an automaton deed on the less populated side', function() {
        const player = this.players[0];
        player.leftmostLocation = () => ({order: -2});
        player.rightmostLocation = () => ({order: 3});
        player.addDeedToLeft = jasmine.createSpy('left');
        player.addDeedToRight = jasmine.createSpy('right');
        this.game.automaton = player;
        const card = {title: 'deed'};
        new DeedPrompt(this.game, player, card, 'ability').continue();
        expect(player.addDeedToLeft).toHaveBeenCalledWith(card);
        expect(player.addDeedToRight).not.toHaveBeenCalled();
    });
});
