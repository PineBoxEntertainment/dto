import type CardState = require('../../server/game/CardState.js');
import type {EngineCardData, NumericStat, PrintedNumber} from '../../server/game/types/physicalCards.js';

const fallback: EngineCardData = {type: 'outfit'};
const variableCost: EngineCardData = {cost: 'X', rank: null};
declare const card: CardState;
const value: NumericStat = card.value;
const printed: string | number | null | undefined = card.getPrintedStat('suit');
const cost: PrintedNumber = card.cost;
card.modifyBullets(2);
card.addSuitEffect(fallback, 'Spades');
// @ts-expect-error Missing printed values require explicit handling.
const required: number = card.currentInfluence;
// @ts-expect-error Arithmetic modifiers must be numeric.
card.modifyBullets('2');
// @ts-expect-error Printed costs have a known set of legacy placeholders.
const invalid: EngineCardData = {cost: 'free'};
void [fallback, variableCost, value, printed, cost, required, invalid];
