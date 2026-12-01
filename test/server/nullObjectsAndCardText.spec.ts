import {spyObject, type SpyMethods} from '../helpers/spies.js';
type Action = SpyMethods<'isEventListeningLocation' | 'registerEvents' | 'unregisterEvents'>;
interface Fixture {
    first: Action; second: Action; unrelated: Action;
    card: {location: string; abilities: {actions: Action[]}; action: jasmine.Spy};
    definition: CardTextDefinition<{title: string}, Action>;
    properties: {title: string};
}
import NullCard = require('../../server/game/nullcard');
import NullLocation = require('../../server/game/nulllocation');
import CardTextDefinition = require('../../server/game/CardTextDefinition');

describe('Null engine objects', function(this: Fixture) {
    it('keeps null-card predicates, missing stats, and owner/controller identity behavior', function(this: Fixture) {
        const card = new NullCard();
        expect(card.owner.id).toBe('game');
        expect(card.owner.equals(card.owner)).toBe(false);
        expect(card.controller).not.toBe(card.controller);
        expect(card.getType()).toBe('');
        expect(card.getPrintedStat('bullets')).toBeNull();
        expect(card.getGrit()).toBeNull();
        expect(card.hasKeyword('weapon')).toBe(false);
        expect(card.isInSameLocation({})).toBe(false);
        expect(card.isParticipating()).toBe(false);
        expect(card.allowGameAction('target', {})).toBe(true);
        expect(card.adjacentLocations()).toEqual([]);
    });

    it('keeps null locations empty and ignores occupant conditions', function(this: Fixture) {
        const location = new NullLocation();
        const condition = jasmine.createSpy('condition');
        expect(location.adjacencyMap.size).toBe(0);
        expect(location.occupants).toEqual([]);
        expect(location.getDudes(condition)).toEqual([]);
        expect(condition).not.toHaveBeenCalled();
        expect(location.isAdjacent('townsquare')).toBe(false);
        expect(location.isHome({})).toBe(false);
        expect(location.isTownSquare()).toBe(false);
    });
});

describe('Reusable card-text definitions', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.first = spyObject('first', ['isEventListeningLocation', 'registerEvents', 'unregisterEvents']);
        this.second = spyObject('second', ['isEventListeningLocation', 'registerEvents', 'unregisterEvents']);
        this.first.isEventListeningLocation.and.returnValue(true);
        this.second.isEventListeningLocation.and.returnValue(false);
        this.unrelated = spyObject('unrelated', ['isEventListeningLocation', 'registerEvents', 'unregisterEvents']);
        this.card = {location: 'play area', abilities: {actions: [this.unrelated]}, action: jasmine.createSpy('action')};
        this.card.action.and.callFake((definition: {title: string}) => {
            const action = definition.title === 'First' ? this.first : this.second;
            this.card.abilities.actions.push(action);
            return action;
        });
        this.definition = new CardTextDefinition();
        this.properties = {title: 'First'};
        this.definition.action(this.properties);
        this.definition.action({title: 'Second'});
    });

    it('retains definition references and registers only actions listening in the current location', function(this: Fixture) {
        this.definition.apply(this.card);
        expect(this.card.action.calls.first().args[0]).toBe(this.properties);
        expect(this.definition.actions).toEqual([this.first, this.second]);
        expect(this.first.isEventListeningLocation).toHaveBeenCalledWith('play area');
        expect(this.first.registerEvents).toHaveBeenCalled();
        expect(this.second.registerEvents).not.toHaveBeenCalled();
    });

    it('removes applied actions while retaining definitions, stored action history, and unrelated abilities', function(this: Fixture) {
        this.definition.apply(this.card);
        this.definition.unapply(this.card);
        expect(this.card.abilities.actions).toEqual([this.unrelated]);
        expect(this.first.unregisterEvents).toHaveBeenCalled();
        expect(this.second.unregisterEvents).not.toHaveBeenCalled();
        expect(this.definition.actions).toEqual([this.first, this.second]);
        this.definition.apply(this.card);
        expect(this.definition.actions).toEqual([this.first, this.second, this.first, this.second]);
        expect(this.definition.actionDefinitions[0]).toBe(this.properties);
    });

    it('retains the existing failure when action definitions do not return an action, after invoking every definition', function(this: Fixture) {
        this.card.action.and.returnValue(undefined);
        expect(() => this.definition.apply(this.card)).toThrowError(TypeError);
        expect(this.card.action.calls.count()).toBe(2);
        expect(this.definition.actions).toEqual([]);
    });
});
