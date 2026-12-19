import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {PlayTarget} from '../../server/game/types/standardPlay.js';
import {game as gameFixture, player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';
import {actionContext} from '../helpers/actionContext.js';
import {spyMethods, type WithSpies} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
import Automaton = require('../../server/game/Solo/automaton.js');
import CardAction = require('../../server/game/cardaction.js');
import DudeCard = require('../../server/game/dudecard.js');
import DeedCard = require('../../server/game/deedcard.js');
import Locations = require('../../server/game/gamelocation.js');
interface Fixture {
    game: WithSpies<Game, 'promptForSelect' | 'promptWithMenu' | 'promptForValue' | 'promptForSuit' | 'resolveAbility'>;
    players: [Automaton, Player];
}
import ContinuousPrompt = require('../../server/game/gamesteps/continuousplayerorderprompt.js');
import CheatingPrompt = require('../../server/game/gamesteps/gambling/cheatingresolutionprompt.js');
import AttachmentPrompt = require('../../server/game/gamesteps/attachmentprompt.js');
import JokerPrompt = require('../../server/game/gamesteps/jokerprompt.js');
import PlayActionPrompt = require('../../server/game/gamesteps/playactionprompt.js');
import DeedPrompt = require('../../server/game/gamesteps/deedstreetsideprompt.js');

describe('Play prompt migration compatibility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spyMethods(gameFixture(), ['promptForSelect', 'promptWithMenu', 'promptForValue', 'promptForSuit', 'resolveAbility']);
        this.players = [new Automaton(this.game, {username: 'first', settings: {}}), playerFixture(this.game, 'second')];
        for(const player of this.players) {
            this.game.playersAndSpectators[player.name] = player;
        }
        this.game.isSolo = () => false;
        this.game.getPlayersInFirstPlayerOrder = () => this.players;
    });

    it('rejects methods that are absent from the active buttons', function(this: Fixture) {
        const prompt = Object.assign(new ContinuousPrompt<DrawCard, Player, Game>(this.game, 'Act'), {secret: jasmine.createSpy('secret')});
        expect(prompt.onMenuCommand(this.players[0], '', 'secret')).toBe(false);
        expect(prompt.secret).not.toHaveBeenCalled();
        expect(prompt.buttons[0].arg).toBeUndefined();
    });

    it('retains truthy custom button completion and bound invocation', function(this: Fixture) {
        const handler = jasmine.createSpy('done').and.returnValue(true);
        const prompt = new ContinuousPrompt(this.game, 'Act', [], {onDone: handler});
        expect(prompt.onMenuCommand(this.players[0], 'chosen', 'onDone')).toBe(true);
        expect(handler).toHaveBeenCalledWith(this.players[0], 'chosen', 'onDone');
        expect(prompt.completed).toBe(true);
    });

    it('retains an undefined cheatin result for the active player', function(this: Fixture) {
        this.players[1].isCheatin = () => undefined; this.players[0].getOpponent = () => this.players[1];
        const prompt = new CheatingPrompt(this.game);
        expect(prompt.activeCondition(this.players[0])).toBeUndefined();
    });

    it('refunds the original ability context when attachment selection is cancelled', function(this: Fixture) {
        const context = actionContext(this.game, this.players[0]);
        const ability = spyMethods(new CardAction<PlayTarget, Player, Game, string, DrawCard>(this.game, context.source,
            {handler: () => true}), ['unpayCosts']);
        context.ability = ability;
        new AttachmentPrompt(this.game, this.players[0], cardFixture(this.players[0]), {context}).continue();
        this.game.promptForSelect.calls.mostRecent().args[1].onCancel();
        expect(ability.unpayCosts).toHaveBeenCalledWith(context);
    });

    it('forwards attachment, target, parameters, and scientist identities', function(this: Fixture) {
        const player = this.players[0];
        const attachment = cardFixture(player, {type_code: 'goods'});
        const target = cardFixture(player);
        const parameters = {scientist: new DudeCard(player, {type_code: 'dude'}), playingType: 'ability' as const};
        const completed = jasmine.createSpy('completed');
        const attach = spyOn(player, 'attach').and.callFake((card: DrawCard, host: DrawCard, _type: string,
            callback: (card: DrawCard, host: DrawCard) => unknown) => callback(card, host));
        new AttachmentPrompt(this.game, player, attachment, parameters, completed).continue();
        this.game.promptForSelect.calls.mostRecent().args[1].onSelect(player, target);
        expect(completed).toHaveBeenCalledWith(attachment, target, parameters);
        expect(attach.calls.mostRecent().args[4]).toBe(parameters.scientist);
    });

    it('coerces joker values and applies the pull bonus before selecting a suit', function(this: Fixture) {
        const card = cardFixture(this.players[0], {type_code: 'joker'});
        const callback = jasmine.createSpy('pull');
        const prompt = new JokerPrompt(this.game, card, callback, 2);
        prompt.selectJokerValue(this.players[0], '7');
        expect(prompt.selectedValue).toBe(9);
        expect(this.game.promptForSuit).toHaveBeenCalled();
        prompt.selectJokerSuit(this.players[0], 'H');
        expect(callback).toHaveBeenCalledWith(card, 9, 'H');
    });

    it('resolves the selected action with the original mutable context', function(this: Fixture) {
        const context = actionContext(this.game, this.players[0]);
        const actions = ['first', 'second'].map(title => new CardAction<PlayTarget, Player, Game, string, DrawCard>(
            this.game, context.source, {title, handler: () => true}));
        const prompt = new PlayActionPrompt(this.game, this.players[0], actions, context);
        prompt.continue();
        const menu = this.game.promptWithMenu.calls.mostRecent().args[2] as Parameters<Game['promptWithMenu']>[2];
        expect(defined(menu.activePrompt.buttons).map(button => button.arg)).toEqual([0, 1]);
        prompt.selectAction(this.players[0], 1);
        expect(context.ability).toBe(actions[1]);
        expect(this.game.resolveAbility).toHaveBeenCalledWith(actions[1], context);
    });

    it('places an automaton deed on the less populated side', function(this: Fixture) {
        const player = this.players[0];
        const left = new DeedCard(player, {type_code: 'deed'}), right = new DeedCard(player, {type_code: 'deed'});
        player.leftmostLocation = () => new Locations.GameLocation(this.game, left, null, -2);
        player.rightmostLocation = () => new Locations.GameLocation(this.game, right, null, 3);
        spyOn(player, 'addDeedToLeft'); spyOn(player, 'addDeedToRight');
        this.game.automaton = player;
        const card = new DeedCard(player, {title: 'deed', type_code: 'deed'});
        const placed = jasmine.createSpy('placed');
        new DeedPrompt(this.game, player, card, placed, () => {}).continue();
        expect(placed).toHaveBeenCalledTimes(1);
        expect(player.addDeedToLeft).toHaveBeenCalledWith(card);
        expect(player.addDeedToRight).not.toHaveBeenCalled();
    });
});
