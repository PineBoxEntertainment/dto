import HandResult = require('../../server/game/handresult.js');
import type {PokerCard, HandRank} from '../../server/game/types/poker.js';

declare const cards: PokerCard[];
const result: HandRank = new HandResult(cards, false, true).getHandRank();
const modifier: number | undefined = result.jokerMod;
void modifier;
// @ts-expect-error Poker cards require a game element type accessor.
new HandResult([{value: 13, suit: 'Clubs', code: '10040'}], false);
// @ts-expect-error Printed values are numeric.
new HandResult([{value: 'K', code: 'ordinary', getType: () => 'dude'}], false);
