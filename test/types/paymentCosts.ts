import Costs = require('../../server/game/costs.js');
import type {StandardPlayContext} from '../../server/game/types/standardPlay.js';
import type {PaymentCost} from '../../server/game/types/paymentCosts.js';
import type {GhostRockPayment} from '../../server/game/types/ghostRock.js';
type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
export type SourceIsTyped = Assert<IsTyped<StandardPlayContext['source']>>;
export type PaymentIsTyped = Assert<IsTyped<GhostRockPayment['source']>>;
export function checkPayments(): PaymentCost<StandardPlayContext>[] {
    return [
        ...Costs.playAction<StandardPlayContext>(),
        Costs.payGhostRock<StandardPlayContext>(context => context.source.uuid.length, true, context => context.player.name.length),
        Costs.payXGhostRock<StandardPlayContext>(() => 0, context => context.source.uuid.length)
    ];
}
