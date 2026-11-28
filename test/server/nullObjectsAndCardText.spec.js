const NullCard = require('../../server/game/nullcard');
const NullLocation = require('../../server/game/nulllocation');
const CardTextDefinition = require('../../server/game/CardTextDefinition');

describe('Null engine objects', function() {
    it('keeps null-card predicates, missing stats, and owner/controller identity behavior', function() {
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

    it('keeps null locations empty and ignores occupant conditions', function() {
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

describe('Reusable card-text definitions', function() {
    beforeEach(function() {
        this.first = jasmine.createSpyObj('first', ['isEventListeningLocation', 'registerEvents', 'unregisterEvents']);
        this.second = jasmine.createSpyObj('second', ['isEventListeningLocation', 'registerEvents', 'unregisterEvents']);
        this.first.isEventListeningLocation.and.returnValue(true);
        this.second.isEventListeningLocation.and.returnValue(false);
        this.unrelated = {};
        this.card = {location: 'play area', abilities: {actions: [this.unrelated]}, action: jasmine.createSpy('action')};
        this.card.action.and.callFake(definition => {
            const action = definition.title === 'First' ? this.first : this.second;
            this.card.abilities.actions.push(action);
            return action;
        });
        this.definition = new CardTextDefinition();
        this.properties = {title: 'First'};
        this.definition.action(this.properties);
        this.definition.action({title: 'Second'});
    });

    it('retains definition references and registers only actions listening in the current location', function() {
        this.definition.apply(this.card);
        expect(this.card.action.calls.first().args[0]).toBe(this.properties);
        expect(this.definition.actions).toEqual([this.first, this.second]);
        expect(this.first.isEventListeningLocation).toHaveBeenCalledWith('play area');
        expect(this.first.registerEvents).toHaveBeenCalled();
        expect(this.second.registerEvents).not.toHaveBeenCalled();
    });

    it('removes applied actions while retaining definitions, stored action history, and unrelated abilities', function() {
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

    it('retains the existing failure when action definitions do not return an action, after invoking every definition', function() {
        this.card.action.and.returnValue(undefined);
        expect(() => this.definition.apply(this.card)).toThrowError(TypeError);
        expect(this.card.action.calls.count()).toBe(2);
        expect(this.definition.actions).toEqual([]);
    });
});
