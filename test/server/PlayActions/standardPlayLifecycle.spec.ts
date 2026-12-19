import {game as gameFixture, card as cardFixture, spiedPlayer} from '../../helpers/fixtures.js';
import {actionContext} from '../../helpers/actionContext.js';

import PutEvent = require('../../../server/game/GameActions/PutIntoPlay.js');
import SingleCostReducer = require('../../../server/game/singlecostreducer.js');
import type {StandardPlayProperties, StandardPlayContext, StandardPlayEvent} from '../../../server/game/types/standardPlay.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import StandardActions = require('../../../server/game/PlayActions/StandardActions.js');
import PutIntoPlay = require('../../../server/game/PlayActions/PutIntoPlayCardAction.js');

describe('Standard play migration compatibility', function() {
    it('retains the supplied properties object and adds the legacy playingType alias', function() {
        const properties: StandardPlayProperties = {playType: 'ability', abilitySourceType: 'card'};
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
                Reflect.deleteProperty(properties, key);
            }
            Object.assign(properties, saved);
        }
    });

    it('skips creating a temporary reducer for a zero reduction', function() {
        const action = StandardActions.putIntoPlay({playType: 'ability', abilitySourceType: 'card', reduceAmount: 0});
        const game = gameFixture();
        const player = spiedPlayer(['addCostReducer']);
        action.cost = [];
        action.resolveCosts(actionContext(game, player));
        expect(player.addCostReducer).not.toHaveBeenCalled();
    });

    it('removes the reducer before passing the original event to the callback', function() {
        const calls: unknown[] = [];
        const game = gameFixture();
        const player = spiedPlayer(['removeCostReducer']);
        player.removeCostReducer.and.callFake((reducer: object) => calls.push(reducer));
        const source = cardFixture(player);
        const event = PutEvent.createEvent({player, card: source});
        spyOn(game, 'resolveGameAction').and.returnValue(event);
        const callback = (received: StandardPlayEvent) => calls.push(received);
        const action = StandardActions.putIntoPlay({playType: 'ability', abilitySourceType: 'card'}, callback);
        action.costReducer = new SingleCostReducer<DrawCard, StandardPlayContext, Game, null, Player>(game, player, null, {card: source, amount: 1});
        action.executeHandler(actionContext(game, player, source));
        expect(calls).toEqual([]);
        event.executePostHandler();
        expect(calls).toEqual([action.costReducer, event]);
    });
});
