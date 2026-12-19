import Game = require('../../server/game/game.js');
import DudeCard = require('../../server/game/dudecard.js');
import Event = require('../../server/game/event.js');
import GhostRockSource = require('../../server/game/GhostRockSource.js');
import CardAction = require('../../server/game/cardaction.js');
import AbilityDsl = require('../../server/game/abilitydsl.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type {GhostRockSpend} from '../../server/game/types/ghostRock.js';
import type {GameEvent} from '../../server/game/types/gameEvents.js';
import {ShotgunPilot, ReactionPilot, JobPilot, SpellPilot, TechniquePilot, LegendPilot, OutfitPilot, SoloPilot} from '../types/engineDslPilots.js';

function fixture() {
    const game = new Game({id: 'dsl', name: 'DSL', owner: {username: 'Alice'}, players: {
        Alice: {id: 'alice', user: {username: 'Alice', settings: {}}}
    }});
    const [player] = game.getPlayers();
    const card = new DudeCard(player, {title: 'Dude', type_code: 'dude'});
    return {game, player, card};
}

describe('Engine DSL milestone exit pilots', () => {
    it('constructs all eight representative typed card definitions', () => {
        const {player} = fixture();
        const constructors = [ShotgunPilot, ReactionPilot, JobPilot, SpellPilot, TechniquePilot, LegendPilot, OutfitPilot, SoloPilot];
        for(const Card of constructors) {
            const type = Card === SpellPilot ? 'spell' : Card === TechniquePilot || Card === JobPilot ? 'action' :
                Card === ShotgunPilot ? 'goods' : Card === LegendPilot ? 'legend' : Card === OutfitPilot ? 'outfit' : 'dude';
            const pilot = new Card(player, {title: Card.name, type_code: type, keywords: 'Technique'});
            const count = pilot.abilities.actions.length + pilot.abilities.reactions.length + pilot.abilities.persistentEffects.length;
            expect(count).toBeGreaterThan(0);
        }
    });

    it('dispatches the named reaction predicate with its original card payload', () => {
        const {player, card} = fixture();
        const pilot = new ReactionPilot(player, {title: 'Reaction', type_code: 'dude'});
        const event = Event.create('onCardBooted', {card});
        expect(pilot.abilities.reactions[0].isTriggeredByEvent(event)).toBe(true);
        event.cancel();
        expect(pilot.abilities.reactions[0].isTriggeredByEvent(event)).toBe(false);
    });

    it('preserves direct named payloads in handlers and listeners', () => {
        const {game, card} = fixture();
        let handled: DrawCard | undefined;
        let emitted: DrawCard | undefined;
        game.on('onCardBooted', event => {
            emitted = event.card;
        });
        const event = game.raiseEvent('onCardBooted', {card}, event => {
            handled = event.card;
        });
        event.emitTo(game);
        event.executeHandler();
        expect(handled).toBe(card);
        expect(emitted).toBe(card);
    });

    it('retains listener identity when removing a typed callback', () => {
        const {game, card} = fixture();
        let count = 0;
        const listener = (_event: GameEvent<'onCardBooted'>) => {
            count++;
        };
        game.on('onCardBooted', listener);
        game.removeListener('onCardBooted', listener);
        Event.create('onCardBooted', {card}).emitTo(game);
        expect(count).toBe(0);
    });

    it('retains a named conditional listener until its condition succeeds once', () => {
        const {game, card} = fixture();
        let calls = 0;
        let resolved: DrawCard | undefined;
        game.onceConditional('onCardBooted', {condition: event => event.card.booted}, event => {
            calls++; resolved = event.card;
        });
        Event.create('onCardBooted', {card}).emitTo(game);
        expect(calls).toBe(0);
        card.booted = true;
        Event.create('onCardBooted', {card}).emitTo(game);
        Event.create('onCardBooted', {card}).emitTo(game);
        expect(calls).toBe(1);
        expect(resolved).toBe(card);
    });

    it('keeps spending queries distinct from actual payments', () => {
        const {player, card} = fixture();
        let query: Partial<GhostRockSpend> | undefined;
        player.addGhostRockSource(new GhostRockSource(card, params => {
            query = params; return true;
        }));
        player.getSpendableGhostRock();
        expect(query).toEqual({activePlayer: player, playingType: 'ability'});
    });

    it('rejects payment before a card cost has been resolved', () => {
        const {game, player, card} = fixture();
        const action = new CardAction(game, card, {cost: AbilityDsl.costs.bootSelf(), handler: () => {}});
        const context = action.createContext(player);
        context.addCost('selfboot', null);
        expect(() => action.payCosts(context)).toThrowError('Cannot pay an unresolved card cost: selfboot');
    });
});
