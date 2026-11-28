const EventEmitter = require('events');
const ChatCommands = require('../../server/game/chatcommands.js');
const DropCommand = require('../../server/game/ServerCommands/DropCommand.js');
const DudeCard = require('../../server/game/dudecard.js');

describe('Manual command compatibility', function() {
    beforeEach(function() {
        this.game = new EventEmitter();
        Object.assign(this.game, {
            currentPhase: 'high noon', isSolo: () => false,
            addAlert: jasmine.createSpy('alert'), addMessage: jasmine.createSpy('message'),
            raiseEvent: jasmine.createSpy('event'), promptForSelect: jasmine.createSpy('select'),
            promptForYesNo: jasmine.createSpy('consent'), resolveStandardAbility: jasmine.createSpy('ability'),
            queueStep: jasmine.createSpy('step'), townsquare: {uuid: 'townsquare'}
        });
        this.player = {name: 'player', game: this.game, outfit: {uuid: 'home'},
            moveCard: jasmine.createSpy('move'), equals: other => other === this.player};
        this.card = new DudeCard(this.player, {code: 'dude', type_code: 'dude', rank: 5, bullets: 2});
        this.card.location = 'play area';
        this.commands = new ChatCommands(this.game);
    });

    it('retains the command receiver, arguments, event, and explicit-false result', function() {
        const args = ['/draw', '2'];
        let receiver;
        this.commands.commands['/draw'] = function(player, received) {
            receiver = this;
            expect(player).toBe(this.playerForTest);
            expect(received).toBe(args);
            return false;
        };
        this.commands.playerForTest = this.player;
        expect(this.commands.executeCommand(this.player, '/draw', args)).toBe(false);
        expect(receiver).toBe(this.commands);
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onChatCommandCall', {command: '/draw'});
        this.commands.commands['/draw'] = () => {};
        expect(this.commands.executeCommand(this.player, '/draw', args)).toBe(true);
    });

    it('changes printed bullets using both relative and absolute modifiers', function() {
        this.commands.bullets(this.player, ['/bullets', '+3']);
        this.game.promptForSelect.calls.mostRecent().args[1].onSelect(this.player, this.card);
        expect(this.card.bullets).toBe(5);
        this.commands.bullets(this.player, ['/bullets', '1']);
        this.game.promptForSelect.calls.mostRecent().args[1].onSelect(this.player, this.card);
        expect(this.card.bullets).toBe(1);
        this.card.bullets = undefined;
        this.commands.bullets(this.player, ['/bullets', '+']);
        this.game.promptForSelect.calls.mostRecent().args[1].onSelect(this.player, this.card);
        expect(Number.isNaN(this.card.bullets)).toBe(true);
    });

    it('defers an opponent-controlled command until consent without replacing its handler', function() {
        const opponent = {name: 'opponent'};
        this.card.controller = opponent;
        const action = jasmine.createSpy('action');
        this.commands.handleAction(this.player, this.card, 'modify bullets', action);
        expect(action).not.toHaveBeenCalled();
        const prompt = this.game.promptForYesNo.calls.mostRecent().args[1];
        prompt.onNo();
        expect(action).not.toHaveBeenCalled();
        prompt.onYes();
        expect(action).toHaveBeenCalledTimes(1);
    });

    it('passes play-window commands with the original receiver and skips gambling', function() {
        const window = {name: 'high noon', onPass: jasmine.createSpy('pass'), onDone: jasmine.createSpy('done')};
        this.game.currentPlayWindow = window;
        this.commands.pass(this.player);
        this.commands.done(this.player);
        expect(window.onPass).toHaveBeenCalledWith(this.player);
        expect(window.onDone).toHaveBeenCalledWith(this.player);
        window.name = 'gambling';
        this.commands.pass(this.player);
        expect(window.onPass).toHaveBeenCalledTimes(1);
    });

    it('resets raw missing printed stats and keeps token validation', function() {
        this.card.production = 4;
        this.commands.resetStats(this.player, ['/reset-stats', 'production']);
        this.game.promptForSelect.calls.mostRecent().args[1].onSelect(this.player, this.card);
        expect(this.card.production).toBeUndefined();
        expect(this.commands.isValidToken('bounty')).toBe(true);
        expect(this.commands.isValidToken('unknown')).toBe(false);
    });

    it('keeps a private pile move hidden and marks hand-to-being-played cards as unscripted', function() {
        this.card.location = 'hand';
        new DropCommand(this.game, this.player, this.card, 'draw deck').execute();
        expect(this.player.moveCard).toHaveBeenCalledWith(this.card, 'draw deck');
        expect(this.game.addAlert.calls.mostRecent().args[3]).toBe('a card');
        this.game.currentPlayWindow = {};
        new DropCommand(this.game, this.player, this.card, 'being played').execute();
        expect(this.player.unscriptedCardPlayed).toBe(this.card);
    });

    it('routes a same-pile move into an unprinted standard ability with the Town Square target', function() {
        this.card.gamelocation = 'home';
        new DropCommand(this.game, this.player, this.card, 'play area', 'townsquare').execute();
        const args = this.game.resolveStandardAbility.calls.mostRecent().args;
        expect(args[1]).toBe(this.player);
        expect(args[2]).toBe(this.card);
        expect(args[0].printed).toBe(false);
        expect(args[0].targets[0].properties.cardType).toBe('townsquare');
    });

    it('refuses a non-owner street drop and a non-controller action in multiplayer', function() {
        this.card.location = 'hand';
        this.card.controller = {equals: () => false};
        new DropCommand(this.game, this.player, this.card, 'draw deck').execute();
        expect(this.player.moveCard).not.toHaveBeenCalled();
        this.card.controller = this.player;
        this.card.owner = {};
        expect(new DropCommand(this.game, this.player, this.card, 'play area', 'street-left').isValidDropCombination(this.player)).toBe(false);
    });
});
