import Boot = require('../../server/game/costs/BootCost.js');
import Token = require('../../server/game/costs/DiscardTokenCost.js');
import Put = require('../../server/game/costs/PutIntoPlayCost.js');
import type { CostCard, CardCostContext, CardCostAction } from '../../server/game/types/cardCosts.js';

export function checkCardCosts(card: CostCard, context: CardCostContext): void {
    const action: CardCostAction = new Boot();
    action.pay([card], context);
    new Token('ghostrock', 2).pay([card]);
    new Put().isEligible(card, context);
    context.addCost('selfboot', card);
    const paidCards: (CostCard | null | undefined)[] = context.getCostValuesFor('bootLeader');
    // @ts-expect-error Card payments use card arrays.
    action.pay(card, context);
    // @ts-expect-error Token amounts are numeric.
    new Token('ghostrock', 'two');
    // @ts-expect-error Cost history names reflect supported card costs.
    context.addCost('missing', card);
    void paidCards;
}
