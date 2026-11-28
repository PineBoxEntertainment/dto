const StandardActions = require('../../../server/game/PlayActions/StandardActions.js');
const PutIntoPlay = require('../../../server/game/PlayActions/PutIntoPlayCardAction.js');

describe('Standard play migration compatibility', function() {
    it('retains the supplied properties object and adds the legacy playingType alias', function() {
        const properties = {playType: 'ability', abilitySourceType: 'card'};
        const action = new PutIntoPlay(properties);
        expect(action.properties).toBe(properties);
        expect(properties.playingType).toBe('ability');
        expect(action.playTypePlayed()).toBe('ability');
    });

    it('retains shared default properties between helper-created actions', function() {
        const action = StandardActions.putIntoPlayAtLocation('first');
        const properties = action.properties;
        const saved = Object.assign({}, properties);
        try {
            const reduced = StandardActions.putIntoPlayWithReduction(2, 1);
            const next = StandardActions.putIntoPlayAtLocation('second');
            expect(reduced.properties).toBe(properties);
            expect(next.properties).toBe(properties);
            expect(action.properties.targetLocationUuid).toBe('second');
            expect(next.reduceAmount).toBe(2);
        } finally {
            for(const key of Object.keys(properties)) {
                delete properties[key];
            }
            Object.assign(properties, saved);
        }
    });

    it('skips creating a temporary reducer for a zero reduction', function() {
        const action = StandardActions.putIntoPlay({playType: 'ability', abilitySourceType: 'card', reduceAmount: 0});
        const player = jasmine.createSpyObj('player', ['addCostReducer']);
        action.cost = [];
        action.resolveCosts({game: {}, player, source: {}});
        expect(player.addCostReducer).not.toHaveBeenCalled();
    });

    it('removes the reducer before passing the original event to the callback', function() {
        const calls = [];
        const event = {player: {removeCostReducer: reducer => calls.push(reducer)}};
        const handlers = [];
        event.thenExecute = handler => {
            handlers.push(handler); return event;
        };
        const callback = received => calls.push(received);
        const action = StandardActions.putIntoPlay({playType: 'ability', abilitySourceType: 'card'}, callback);
        action.costReducer = {name: 'reducer'};
        action.executeHandler({game: {resolveGameAction: () => event}, player: {}, source: {}});
        handlers.forEach(handler => handler(event));
        expect(calls).toEqual([action.costReducer, event]);
    });
});
