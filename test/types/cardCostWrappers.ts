import DudeCard = require('../../server/game/dudecard.js');
import Builders = require('../../server/game/costs/CostBuilders.js');
import Self = require('../../server/game/costs/SelfCost.js');
import Boot = require('../../server/game/costs/BootCost.js');
import type { CardCostContext, CostCard } from '../../server/game/types/cardCosts.js';

interface Context extends CardCostContext {maxBounty: number}
export function checkCostWrappers(context: Context): void {
    Builders.boot.select<Context>((card, context) => (card instanceof DudeCard ? card.bounty : 0) < context.maxBounty).resolve(context);
    Builders.boot.specific<Context>(context => context.source).pay(context);
    Builders.reveal.selectMultiple<Context>(2, {location: 'hand'}).resolve(context);
    const self = new Self<Context>(new Boot());
    self.pay(context);
    const source: CostCard | undefined = self.resolve(context).value;
    void source;
    // @ts-expect-error Specific factories must return a card.
    Builders.boot.specific<Context>(context => context.maxBounty);
    // @ts-expect-error Selection callbacks keep their concrete context.
    Builders.boot.select<Context>((_card, context) => context.missing);
    // @ts-expect-error Select counts are numeric.
    Builders.reveal.selectMultiple('two');
}
