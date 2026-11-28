import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import {game as gameFixture, player as playerFixture} from '../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
import OutfitCard = require('../../server/game/outfitcard.js');
import PlayWindow = require('../../server/game/gamesteps/playwindow.js');
interface Fixture {
    game: WithSpies<Game, 'addAlert' | 'addMessage' | 'raiseEvent' | 'promptForSelect' | 'promptForYesNo' | 'resolveStandardAbility' | 'queueStep'>;
    player: WithSpies<Player, 'moveCard'>;
    card: DudeCard;
    commands: ChatCommands & {playerForTest?: Player};
}
import ChatCommands = require('../../server/game/chatcommands.js');
import DropCommand = require('../../server/game/ServerCommands/DropCommand.js');
import DudeCard = require('../../server/game/dudecard.js');

describe('Manual command compatibility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spyMethods(gameFixture(), ['addAlert', 'addMessage', 'raiseEvent', 'promptForSelect', 'promptForYesNo', 'resolveStandardAbility', 'queueStep']);
        this.game.currentPhase = 'high noon'; this.game.isSolo = () => false;
        this.game.townsquare.locationCard.uuid = 'townsquare';
        this.player = spyMethods(playerFixture(this.game, 'player'), ['moveCard']);
        this.player.outfit = new OutfitCard(this.player, {type_code: 'outfit'}); this.player.outfit.uuid = 'home';
        this.card = new DudeCard(this.player, {code: 'dude', type_code: 'dude', rank: 5, bullets: 2});
        this.card.location = 'play area';
        this.commands = new ChatCommands(this.game);
    });

    it('retains the command receiver, arguments, event, and explicit-false result', function(this: Fixture) {
        const args = ['/draw', '2'];
        let receiver: ChatCommands | undefined;
        this.commands.commands['/draw'] = function(this: ChatCommands & {playerForTest?: Player}, player, received) {
            // eslint-disable-next-line @typescript-eslint/no-this-alias -- Assert the dynamic receiver supplied by dispatch.
            receiver = this;
            expect(player).toBe(defined(this.playerForTest));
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

    it('changes printed bullets using both relative and absolute modifiers', function(this: Fixture) {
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

    it('defers an opponent-controlled command until consent without replacing its handler', function(this: Fixture) {
        const opponent = playerFixture(this.game, 'opponent');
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

    it('passes play-window commands with the original receiver and skips gambling', function(this: Fixture) {
        const window = spyMethods(new PlayWindow<DrawCard, Player, Game>(this.game, 'high noon', 'Act'), ['onPass', 'onDone']);
        this.game.currentPlayWindow = window;
        this.commands.pass(this.player);
        this.commands.done(this.player);
        expect(window.onPass).toHaveBeenCalledWith(this.player);
        expect(window.onDone).toHaveBeenCalledWith(this.player);
        window.name = 'gambling';
        this.commands.pass(this.player);
        expect(window.onPass).toHaveBeenCalledTimes(1);
    });

    it('resets raw missing printed stats and keeps token validation', function(this: Fixture) {
        this.card.production = 4;
        this.commands.resetStats(this.player, ['/reset-stats', 'production']);
        this.game.promptForSelect.calls.mostRecent().args[1].onSelect(this.player, this.card);
        expect(this.card.production).toBeUndefined();
        expect(this.commands.isValidToken('bounty')).toBe(true);
        expect(this.commands.isValidToken('unknown')).toBe(false);
    });

    it('keeps a private pile move hidden and marks hand-to-being-played cards as unscripted', function(this: Fixture) {
        this.card.location = 'hand';
        new DropCommand(this.game, this.player, this.card, 'draw deck').execute();
        expect(this.player.moveCard).toHaveBeenCalledWith(this.card, 'draw deck');
        expect(this.game.addAlert.calls.mostRecent().args[3]).toBe('a card');
        this.game.currentPlayWindow = new PlayWindow<DrawCard, Player, Game>(this.game, 'high noon', 'Act');
        new DropCommand(this.game, this.player, this.card, 'being played').execute();
        expect(this.player.unscriptedCardPlayed).toBe(this.card);
    });

    it('routes a same-pile move into an unprinted standard ability with the Town Square target', function(this: Fixture) {
        this.card.gamelocation = 'home';
        new DropCommand(this.game, this.player, this.card, 'play area', 'townsquare').execute();
        const args = this.game.resolveStandardAbility.calls.mostRecent().args;
        expect(args[1]).toBe(this.player);
        expect(args[2]).toBe(this.card);
        expect(args[0].printed).toBe(false);
        expect(args[0].targets[0].properties.cardType).toBe('townsquare');
    });

    it('refuses a non-owner street drop and a non-controller action in multiplayer', function(this: Fixture) {
        this.card.location = 'hand';
        this.card.controller = playerFixture(this.game, 'opponent');
        new DropCommand(this.game, this.player, this.card, 'draw deck').execute();
        expect(this.player.moveCard).not.toHaveBeenCalled();
        this.card.controller = this.player;
        this.card.owner = playerFixture(this.game, 'owner');
        expect(new DropCommand(this.game, this.player, this.card, 'play area', 'street-left').isValidDropCombination(this.player)).toBe(false);
    });
});
