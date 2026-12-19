import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {PlayTarget} from '../../server/game/types/standardPlay.js';
import {game as gameFixture, player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';
import {spyMethods} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
import type {AbilityTriggerEvent, ReactionProperties, ReactionContext} from '../../server/game/types/triggeredAbilities.js';
type Properties = ReactionProperties<PlayTarget, Player, Game, AbilityTriggerEvent, string, DrawCard> & {when: {onTest: () => boolean}};
type Context = ReactionContext<PlayTarget, Player, Game, AbilityTriggerEvent, string, DrawCard>;
import Event = require('../../server/game/event.js');
import TriggeredAbility = require('../../server/game/triggeredability.js');
import TriggeredAbilityContext = require('../../server/game/TriggeredAbilityContext.js');
import CardReaction = require('../../server/game/cardreaction.js');
import CardTraitReaction = require('../../server/game/cardtraitreaction.js');

function fixture() {
    const game = spyMethods(gameFixture(), ['getPlayers', 'registerAbility', 'resolveGameAction', 'wasHeadlineUsed']);
    const player = playerFixture(game, 'owner'), other = playerFixture(game, 'other');
    player.canTrigger = () => true; player.isCardInPlayableLocation = () => true;
    other.canTrigger = () => true;
    const card = cardFixture(player, {title: 'Test card'});
    card.location = 'play area'; player.availableGrifterActions = 1;
    card.hasKeyword = () => false; card.canUseControllerAbilities = () => false;
    card.isAnyBlank = () => false; card.isTraitBlank = () => false;
    game.getPlayers.and.returnValue([player, other]);
    game.resolveGameAction.and.returnValue(new Event('resolved', {}));
    const properties: Properties = {when: {onTest: () => true}, handler: () => true};
    const event = new Event('onTest', {});
    return {game, player, other, card, properties, event};
}

describe('triggered ability lifecycle', () => {
    it('registers once, retains handler identity, and re-registers after cleanup', () => {
        const {game, card, properties, event} = fixture();
        const ability = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, properties);
        const roundListeners = game.listeners('onRoundEnded');
        ability.registerEvents();
        const handler = game.listeners('onTest:reaction')[0];
        ability.registerEvents();
        expect(game.listenerCount('onTest:reaction')).toBe(1);
        expect(game.listenerCount('onRoundEnded')).toBe(roundListeners.length + 1);
        game.emit('onTest:reaction', event);
        expect(game.registerAbility).toHaveBeenCalledWith(ability, event);
        ability.usage.increment();
        ability.unregisterEvents();
        expect(game.listenerCount('onTest:reaction')).toBe(0);
        expect(game.listeners('onRoundEnded')).toEqual(roundListeners);
        expect(ability.usage.useCount).toBe(0);
        expect(ability.events).toBeNull();
        ability.unregisterEvents();
        ability.registerEvents();
        expect(game.listenerCount('onTest:reaction')).toBe(1);
        expect(game.listeners('onTest:reaction')[0]).not.toBe(handler);
    });

    it('keeps other subscriptions when unregistering its own listeners', () => {
        const {game, card, properties} = fixture();
        const otherListener = () => {};
        game.on('onTest:reaction', otherListener);
        const ability = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, properties);
        ability.registerEvents();
        ability.unregisterEvents();
        expect(game.listeners('onTest:reaction')).toEqual([otherListener]);
    });

    it('ignores absent, false, and cancelled trigger conditions', () => {
        const {game, card, properties, event} = fixture();
        const ability = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, properties);
        expect(ability.triggersFor('onMissing')).toBe(false);
        ability.eventHandler(new Event('onMissing', {}));
        properties.when.onTest = () => false;
        ability.eventHandler(event);
        properties.when.onTest = jasmine.createSpy('when').and.returnValue(true);
        event.cancel();
        ability.eventHandler(event);
        expect(properties.when.onTest).not.toHaveBeenCalled();
        expect(game.registerAbility).not.toHaveBeenCalled();
    });

    it('retains controller/delegated-player filtering and context identities', () => {
        const {game, card, properties, event, player, other} = fixture();
        card.canUseControllerAbilities = candidate => candidate === other;
        const ability = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, properties);
        const contexts = ability.createContext(event);
        expect(contexts.map(context => context.player)).toEqual([player, other]);
        for(const context of contexts) {
            expect(context.source).toBe(card);
            expect(context.game).toBe(game);
            expect(context.ability).toBe(ability);
            expect(context.event).toBe(event);
        }
    });

    it('allows a custom triggering-player predicate', () => {
        const {game, card, properties, event, other} = fixture();
        properties.player = candidate => candidate === other;
        expect(new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, properties).createContext(event).map(context => context.player)).toEqual([other]);
    });

    it('uses the default grifter condition only when no explicit trigger was supplied', () => {
        const {game, card} = fixture();
        const ability = new TriggeredAbility<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, 'reaction', {grifter: true, handler: () => true});
        const event = new Event('onSetupFinished', {});
        expect(ability.isTriggeredByEvent(event)).toBe(true);
        card.controller.availableGrifterActions = 0;
        expect(ability.isTriggeredByEvent(event)).toBe(false);
        const custom = new TriggeredAbility<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, 'reaction', {grifter: true, when: {onTest: () => true}, handler: () => true});
        expect(custom.triggersFor('onSetupFinished')).toBe(false);
    });

    it('retains playable-action listening locations and condition-card eligibility', () => {
        const {game, card, properties, player, event} = fixture();
        card.getType = () => 'action';
        card.hasKeyword = keyword => keyword === 'condition';
        player.isCardInPlayableLocation = jasmine.createSpy('playable').and.returnValue(false);
        const ability = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, Object.assign({}, properties, {ignoreActionCosts: true}));
        expect(ability.location).toEqual(['hand']);
        expect(ability.isEventListeningLocation('hand')).toBe(true);
        expect(ability.isEventListeningLocation('play area')).toBe(true);
        expect(ability.isEventListeningLocation('discard pile')).toBe(false);
        expect(ability.meetsRequirements(defined(ability.createContext(event)[0]))).toBe(true);
        expect(player.isCardInPlayableLocation).not.toHaveBeenCalled();
        card.location = 'hand';
        expect(ability.meetsRequirements(defined(ability.createContext(event)[0]))).toBe(false);
        expect(player.isCardInPlayableLocation).toHaveBeenCalledWith(card, 'play');
    });

    it('preserves configured location array identity and limits outside playable areas', () => {
        const {game, card, properties} = fixture();
        const location = ['play area', 'discard pile'];
        const ability = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, Object.assign({}, properties, {location}));
        expect(ability.location).toBe(location);
        card.location = 'hand';
        ability.incrementLimit();
        expect(ability.usage.useCount).toBe(0);
        card.location = 'discard pile';
        ability.incrementLimit();
        expect(ability.usage.useCount).toBe(1);
    });

    it('keeps ordinary permission restrictions separate from forced trait restrictions', () => {
        const {game, card, properties, event, player} = fixture();
        player.canTrigger = () => false;
        const reaction = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, properties);
        const trait = new CardTraitReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, properties);
        expect(reaction.meetsRequirements(defined(reaction.createContext(event)[0]))).toBe(false);
        expect(trait.meetsRequirements(defined(trait.createContext(event)[0]))).toBe(true);
        card.isTraitBlank = () => true;
        expect(trait.meetsRequirements(defined(trait.createContext(event)[0]))).toBe(false);
    });

    it('rejects blanked, disabled, exhausted, and wrong-location reactions', () => {
        const {game, card, properties, event} = fixture();
        const ability = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, properties);
        const context = defined(ability.createContext(event)[0]);
        ability.cannotBeUsed = true;
        expect(ability.meetsRequirements(context)).toBe(false);
        ability.cannotBeUsed = false;
        card.isAnyBlank = () => true;
        expect(ability.meetsRequirements(context)).toBe(false);
        card.isAnyBlank = () => false;
        ability.usage.increment();
        expect(ability.meetsRequirements(context)).toBe(false);
        ability.usage.reset();
        card.location = 'hand';
        expect(ability.meetsRequirements(context)).toBe(false);
    });

    it('retains grifter expenditure, headline restrictions, and react play type', () => {
        const {game, card, properties, event} = fixture();
        card.hasKeyword = keyword => ['grifter', 'headline'].includes(keyword);
        const ability = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, properties);
        const context = defined(ability.createContext(event)[0]);
        expect(ability.meetsRequirements(context)).toBe(true);
        ability.executeHandler(context);
        expect(ability.usage.useCount).toBe(1);
        expect(card.controller.availableGrifterActions).toBe(0);
        expect(ability.playTypePlayed()).toBe('react');
        ability.usage.reset();
        expect(ability.meetsRequirements(context)).toBe(false);
        card.controller.availableGrifterActions = 1;
        game.wasHeadlineUsed.and.returnValue(true);
        expect(ability.meetsRequirements(context)).toBe(false);
    });

    it('retains dynamic reaction titles and the missing-title sentinel', () => {
        const {game, card, properties, event} = fixture();
        const plain = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, properties);
        expect(plain.getTitle(defined(plain.createContext(event)[0]))).toBeNull();
        const titled = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, Object.assign({}, properties, {title: (context: Context) => context.event.name}));
        expect(titled.getTitle(defined(titled.createContext(event)[0]))).toBe('onTest');
        const literal = new CardReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>(game, card, Object.assign({}, properties, {title: 'Literal'}));
        expect(() => literal.getTitle(defined(literal.createContext(event)[0]))).toThrowError(TypeError);
    });

    it('forwards cancellation and replacement handlers to the original event', () => {
        const {game, card, event, player} = fixture();
        const context = new TriggeredAbilityContext({game, source: card, event, player});
        const handler = jasmine.createSpy('replacement');
        context.replaceHandler(handler);
        event.executeHandler();
        expect(handler).toHaveBeenCalledWith(event);
        context.cancel();
        expect(event.cancelled).toBe(true);
    });
});
