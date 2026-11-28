import {game as gameFixture, player as playerFixture, card as cardFixture} from './fixtures.js';
import {spyMethods} from './spies.js';
import type {CardCostContext} from '../../server/game/types/cardCosts.js';

export function costContext(game = gameFixture(), player = playerFixture(game), source = cardFixture(player)) {
    const context: CardCostContext = {
        game, player, source,
        addCost() {},
        getCostValuesFor() {
            return [];
        },
        saveCostCardsInfo() {}
    };
    return spyMethods(context, ['addCost', 'getCostValuesFor', 'saveCostCardsInfo']);
}
