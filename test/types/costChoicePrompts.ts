import Choice = require('../../server/game/costs/choosecost.js');
import XPrompt = require('../../server/game/costs/XValuePrompt.js');
import AnyNumber = require('../../server/game/costs/AnyNumberCost.js');
import DeckDiscard = require('../../server/game/costs/DiscardFromDeckCost.js');
import type {XCostContext, CardCostContext, CostCard} from '../../server/game/types/cardCosts.js';

interface Context extends XCostContext {maximum: number}
export function checkCostChoices(context: Context, cards: CardCostContext): void {
    const cost = {canPay: (context: Context) => context.maximum > 0, resolve: (_context: Context, result: {resolved: boolean}) => result, pay: (context: Context) => context.grCost};
    new Choice<Context>({Pay: cost}).resolve(context);
    new XPrompt(1, context.maximum, context).resolveCost(context.player, 2);
    new AnyNumber<Context>({cost, max: context => context.maximum}).resolve(context);
    const card: CostCard | undefined = new DeckDiscard().resolve(cards).value;
    // @ts-expect-error X values are numeric.
    new XPrompt(1, 2, context).resolveCost(context.player, 'two');
    // @ts-expect-error Maximum callbacks keep the concrete context.
    new AnyNumber<Context>({cost, max: context => context.missing});
    void card;
}
