import Effects = require('../../../server/game/effects.js');
import {game as gameFixture, player as playerFixture, card as cardFixture} from '../../helpers/fixtures.js';
import {spyMethods} from '../../helpers/spies.js';
import {defined} from '../../helpers/assertions.js';

type ControlContext = Parameters<ReturnType<typeof Effects.takeControl>['apply']>[1];

function fixture() {
    const game = spyMethods(gameFixture(), ['raiseEvent']);
    const owner = playerFixture(game, 'owner');
    const controller = playerFixture(game, 'controller');
    owner.canPutIntoPlay = () => true; controller.canPutIntoPlay = () => true;
    const card = cardFixture(owner); card.location = 'play area';
    owner.cardsInPlay = [card]; owner.allCards = [card]; controller.allCards = [];
    const context: ControlContext = {game, player: owner, source: card};
    return {game, owner, controller, card, context};
}

// The former six disabled cases called removed BaseCard source-stack methods.
// These exercise the corresponding current Game/effect control boundaries.
describe('Current card control lifecycle', () => {
    it('applies a sourced control effect and retains ownership', () => {
        const {game, owner, controller, card, context} = fixture();
        Effects.takeControl(controller).apply(card, context);
        expect(card.controller).toBe(controller); expect(card.owner).toBe(owner);
        expect(controller.cardsInPlay).toEqual([card]); expect(owner.cardsInPlay).toEqual([]);
        expect(controller.allCards).toEqual([card]); expect(owner.allCards).toEqual([]);
        expect(defined(context.originalController)[card.uuid]).toBe(owner);
        expect(game.raiseEvent).toHaveBeenCalledWith('onCardTakenControl', {card});
    });

    it('restores the original controller and clears the effect record on unapply', () => {
        const {owner, controller, card, context} = fixture();
        const effect = Effects.takeControl(controller);
        effect.apply(card, context); effect.unapply(card, context);
        expect(card.controller).toBe(owner); expect(card.owner).toBe(owner);
        expect(owner.cardsInPlay).toEqual([card]); expect(controller.cardsInPlay).toEqual([]);
        expect(defined(context.originalController)[card.uuid]).toBeUndefined();
    });

    it('tracks the original controller separately for each affected card', () => {
        const {game, owner, controller, card, context} = fixture();
        const other = cardFixture(owner); other.location = 'play area';
        owner.cardsInPlay.push(other); defined(owner.allCards).push(other);
        const effect = Effects.takeControl(controller);
        effect.apply(card, context); effect.apply(other, context);
        effect.unapply(card, context);
        expect(card.controller).toBe(owner); expect(other.controller).toBe(controller);
        expect(defined(context.originalController)[other.uuid]).toBe(owner);
        effect.unapply(other, context);
        expect(other.controller).toBe(owner); expect(context.originalController).toEqual({});
        expect(game.raiseEvent.calls.count()).toBe(4);
    });

    it('evaluates a dynamic controller when the effect is applied', () => {
        const {game, owner, controller, card, context} = fixture();
        let selected = owner;
        const select = jasmine.createSpy('controller').and.callFake(() => selected);
        const effect = Effects.takeControl(select);
        expect(select).not.toHaveBeenCalled();
        selected = controller; effect.apply(card, context);
        expect(select).toHaveBeenCalledTimes(1); expect(card.controller).toBe(controller);
        expect(game.raiseEvent).toHaveBeenCalled();
    });

    it('leaves control and collections unchanged when entry is refused', () => {
        const {game, owner, controller, card} = fixture();
        const callback = jasmine.createSpy('completed');
        controller.canPutIntoPlay = () => false;
        game.takeControl(controller, card, callback);
        expect(card.controller).toBe(owner); expect(owner.cardsInPlay).toEqual([card]);
        expect(controller.cardsInPlay).toEqual([]); expect(owner.allCards).toEqual([card]);
        expect(controller.allCards).toEqual([]);
        expect(callback).not.toHaveBeenCalled(); expect(game.raiseEvent).not.toHaveBeenCalled();
    });

    it('does not duplicate cards or emit a change for the existing controller', () => {
        const {game, owner, card} = fixture();
        const callback = jasmine.createSpy('completed');
        game.takeControl(owner, card, callback);
        expect(card.controller).toBe(owner); expect(owner.cardsInPlay).toEqual([card]);
        expect(owner.allCards).toEqual([card]);
        expect(callback).not.toHaveBeenCalled(); expect(game.raiseEvent).not.toHaveBeenCalled();
    });
});
