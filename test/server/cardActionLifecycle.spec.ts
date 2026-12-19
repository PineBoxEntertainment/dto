import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {PlayTarget} from '../../server/game/types/standardPlay.js';
import {game as gameFixture, player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';
import {spyMethods} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
import Event = require('../../server/game/event.js');
import type {CardActionProperties} from '../../server/game/types/cardActions.js';
import PlayWindow = require('../../server/game/gamesteps/playwindow.js');
import DudeCard = require('../../server/game/dudecard.js');
import GameLocation = require('../../server/game/gamelocation.js');
import {shootout} from '../helpers/shootout.js';
type Properties = CardActionProperties<PlayTarget, Player, Game, string, DrawCard>;
import CardAction = require('../../server/game/cardaction.js');

function fixture(properties: Properties = {}) {
    const game = spyMethods(gameFixture(), ['resolveAbility', 'resolveGameAction']);
    const player = spyMethods(playerFixture(game), ['isCardInPlayableLocation']);
    player.isAllowed = () => true; player.canTrigger = () => true;
    player.canPlayCheatinResolution = () => true;
    player.isCardInPlayableLocation.and.returnValue(true);
    const card = spyMethods(cardFixture(player), ['allowGameAction']);
    card.location = 'play area'; card.hasKeyword = () => false;
    card.isAnyBlank = () => false; card.isTotem = () => false;
    card.getGameLocation = () => game.townsquare;
    game.currentPlayWindow = new PlayWindow(game, 'high noon', 'Choose action');
    game.getCurrentPlayWindowName = () => 'high noon';
    game.isShootoutPlayWindow = () => false; game.wasHeadlineUsed = () => false;
    game.resolveGameAction.and.returnValue(new Event('resolved', {}));
    const action = new CardAction<PlayTarget, Player, Game, string, DrawCard>(game, card,
        Object.assign({title: 'Test action', playType: 'noon', handler: () => true}, properties));
    return {game, player, card, action};
}

function inactiveShootout(game: Game, player: Player) {
    const result = spyMethods(shootout(game, new DudeCard(player, {type_code: 'dude'})), ['isInShootout']);
    result.isInShootout.and.returnValue(false);
    return result;
}

describe('card action lifecycle', () => {
    it('retains activation context identities and combo state when queuing resolution', () => {
        const {game, player, card, action} = fixture();
        action.options.comboNumber = 2;
        expect(action.execute(player)).toBe(true);
        const context = action.activationContexts[0];
        expect(context.game).toBe(game);
        expect(context.player).toBe(player);
        expect(context.source).toBe(card);
        expect(context.ability).toBe(action);
        expect(context.comboNumber).toBe(2);
        expect(game.resolveAbility).toHaveBeenCalledWith(action, context);
    });
    it('does not record rejected activations', () => {
        const {game, player, action} = fixture({condition: () => false});
        expect(action.execute(player)).toBe(false);
        expect(action.activationContexts).toEqual([]);
        expect(game.resolveAbility).not.toHaveBeenCalled();
    });
    it('preserves location identity and separates menu visibility from permission', () => {
        const locations = ['hand', 'play area'];
        const {player, card, action} = fixture({location: locations, clickToActivate: true});
        expect(action.location).toBe(locations);
        expect(action.allowMenu()).toBe(true);
        player.canTrigger = () => false;
        expect(action.getMenuItem(7, player).disabled).toBe(true);
        expect(action.isClickToActivate()).toBe(true);
        card.location = 'discard pile';
        expect(action.allowMenu()).toBe(false);
        expect(action.isEventListeningLocation('hand')).toBe(true);
    });
    it('reports exhausted usage and honors allowUsed', () => {
        const {player, action} = fixture();
        action.usage.increment();
        const menu = action.getMenuItem({index: 3}, player);
        expect(menu).toEqual({text: 'Test action', method: 'doAction', arg: {index: 3}, triggeringPlayer: 'controller', disabled: true, menuIcon: 'hourglass'});
        action.options.allowUsed = true;
        expect(action.getMenuItem(3, player).disabled).toBe(false);
    });
    it('reports distinct cost, target, and game-action rejection icons', () => {
        const {action, player} = fixture();
        const canPay = spyOn(action, 'canPayCosts').and.returnValue(false);
        expect(action.getMenuItem(0, player).menuIcon).toBe('usd');
        canPay.and.returnValue(true);
        const canTarget = spyOn(action, 'canResolveTargets').and.returnValue(false);
        expect(action.getMenuItem(0, player).menuIcon).toBe('screenshot');
        canTarget.and.returnValue(true);
        spyOn(defined(action.gameAction), 'allow').and.returnValue(false);
        expect(action.getMenuItem(0, player).menuIcon).toBe('ban-circle');
    });
    it('uses play versus combo permission for action cards', () => {
        const {player, card, action} = fixture();
        card.getType = () => 'action';
        const context = action.createContext(player);
        expect(action.meetsRequirements(context)).toBe(true);
        expect(player.isCardInPlayableLocation).toHaveBeenCalledWith(card, 'play');
        context.comboNumber = 1;
        player.isCardInPlayableLocation.and.returnValue(false);
        expect(action.meetsRequirements(context)).toBe(false);
        expect(player.isCardInPlayableLocation).toHaveBeenCalledWith(card, 'combo');
    });
    it('allows blank game abilities but rejects blank card abilities and used headlines', () => {
        const {game, card, action, player} = fixture();
        card.isAnyBlank = () => true;
        expect(action.meetsRequirements(action.createContext(player))).toBe(false);
        action.abilitySourceType = 'game';
        expect(action.meetsRequirements(action.createContext(player))).toBe(true);
        card.hasKeyword = keyword => keyword === 'headline';
        game.wasHeadlineUsed = () => true;
        expect(action.meetsRequirements(action.createContext(player))).toBe(false);
    });
    it('checks cheatin-resolution eligibility before shootout membership', () => {
        const {game, player, action} = fixture({playType: 'cheatin resolution'});
        game.shootout = inactiveShootout(game, action.card.controller);
        game.isShootoutPlayWindow = () => true;
        player.canPlayCheatinResolution = () => false;
        expect(action.defaultCondition()).toBe(false);
        player.canPlayCheatinResolution = () => true;
        expect(action.defaultCondition()).toBe(true);
    });
    it('restricts totems to their shootout location and exempts outfit goods', () => {
        const {game, card, action} = fixture({playType: 'shootout'});
        game.isShootoutPlayWindow = () => true;
        const currentShootout = inactiveShootout(game, card.controller);
        game.shootout = currentShootout;
        const location = spyOnProperty(currentShootout, 'shootoutLocation', 'get').and.returnValue(game.townsquare);
        card.getType = () => 'spell'; card.isTotem = () => true;
        expect(action.defaultCondition()).toBe(true);
        location.and.returnValue(new GameLocation.GameLocation(game, cardFixture(card.controller, {type_code: 'outfit'}), null, 0));
        expect(action.defaultCondition()).toBe(false);
        card.getType = () => 'goods'; card.parent = cardFixture(card.controller, {type_code: 'outfit'});
        expect(action.defaultCondition()).toBe(true);
        card.parent = cardFixture(card.controller);
        expect(action.defaultCondition()).toBe(false);
        expect(game.shootout.isInShootout).toHaveBeenCalledWith(card);
    });
    it('lets join actions bypass membership and ignores membership outside shootout plays', () => {
        const {game, action} = fixture({playType: 'shootout:join'});
        game.shootout = inactiveShootout(game, action.card.controller); game.isShootoutPlayWindow = () => true;
        expect(action.defaultCondition()).toBe(true);
        action.playType = ['shootout'];
        expect(action.defaultCondition()).toBe(false);
        game.isShootoutPlayWindow = () => false;
        expect(action.defaultCondition()).toBe(true);
    });
    it('checks dynamic and multiple restrictions on the original card/context', () => {
        const {action, player, card} = fixture();
        const context = action.createContext(player);
        card.allowGameAction.and.returnValue(true);
        const callback = jasmine.createSpy('actions').and.returnValue(['moveDude', 'boot']);
        action.actionContext = {card, gameAction: callback};
        expect(action.allowGameAction(context)).toBe(true);
        expect(callback).toHaveBeenCalledWith(card, context);
        expect(card.allowGameAction).toHaveBeenCalledWith(['moveDude', 'boot'], context);
        defined(action.actionContext).gameAction = ['moveDude', 'boot'];
        card.allowGameAction.and.callFake((name: string | string[]) => name !== 'boot');
        expect(action.allowGameAction(context)).toBe(false);
        const replacement = spyMethods(cardFixture(player), ['allowGameAction']);
        replacement.allowGameAction.and.returnValue(false);
        card.allowGameAction.and.callFake(() => {
            action.actionContext = {card: replacement, gameAction: 'boot'};
            return true;
        });
        action.actionContext = {card, gameAction: ['moveDude', 'boot']};
        expect(action.allowGameAction(context)).toBe(false);
        expect(replacement.allowGameAction).toHaveBeenCalledWith('boot', context);
        action.actionContext = {gameAction: 'boot'};
        expect(action.allowGameAction(context)).toBe(true);
    });
    it('keeps the latest activation when deactivating and only refunds that player', () => {
        const unpay = jasmine.createSpy('unpay');
        const {action, player} = fixture({cost: {canPay: () => true, pay: () => {}, canUnpay: () => true, unpay}});
        action.execute(player); action.execute(player);
        const last = action.activationContexts[1];
        expect(action.deactivate(playerFixture(player.game, 'other'))).toBe(false);
        expect(unpay).not.toHaveBeenCalled();
        expect(action.deactivate(player)).toBe(true);
        expect(unpay).toHaveBeenCalledWith(last);
        expect(last.abilityDeactivated).toBe(true);
        expect(action.activationContexts[0].abilityDeactivated).toBeUndefined();
        expect(action.activationContexts.length).toBe(2);
    });
    it('does not refund irreversible costs or create a deactivated flag', () => {
        const {action, player} = fixture({cost: {canPay: () => true, pay: () => {}}});
        expect(action.deactivate(player)).toBe(false);
        action.execute(player);
        expect(action.deactivate(player)).toBe(false);
        expect(action.activationContexts[0].abilityDeactivated).toBeUndefined();
    });
    it('clears activation history at round start and removes only its own listeners', () => {
        const {game, action, player} = fixture();
        const unrelated = () => {};
        const roundListeners = game.listeners('onRoundEnded');
        game.on('onBeginRound', unrelated); action.registerEvents(); action.execute(player);
        game.emit('onBeginRound');
        expect(action.activationContexts).toEqual([]);
        action.usage.increment(); game.emit('onRoundEnded');
        expect(action.usage.isUsed()).toBe(false);
        action.unregisterEvents();
        expect(game.listeners('onBeginRound')).toEqual([unrelated]);
        expect(game.listeners('onRoundEnded')).toEqual(roundListeners);
    });
    it('retains shootout usage reset selection and location-limited increments', () => {
        const {action, card, game} = fixture({playType: 'shootout', repeatable: true, limit: 1, isLimitForRound: true});
        expect(action.usage.eventName).toBe('onShootoutRoundFinished');
        action.registerEvents(); card.location = 'hand'; action.incrementLimit();
        expect(action.usage.useCount).toBe(0);
        card.location = 'play area'; action.incrementLimit();
        expect(action.usage.isUsed()).toBe(true);
        game.emit('onShootoutRoundFinished');
        expect(action.usage.isUsed()).toBe(false);
    });
    it('increments usage after scheduling the handler and retains deferred conditions', () => {
        const ifCondition = () => false; const ifFailMessage = () => 'failed';
        const {game, action, player} = fixture({ifCondition, ifFailMessage});
        expect(action.ifCondition).toBe(ifCondition);
        expect(action.ifFailMessage).toBe(ifFailMessage);
        const context = action.createContext(player);
        game.resolveGameAction.and.returnValue(new Event('scheduled', {}));
        action.executeHandler(context);
        expect(game.resolveGameAction).toHaveBeenCalledWith(action.gameAction, context);
        expect(action.usage.useCount).toBe(1);
    });
});
