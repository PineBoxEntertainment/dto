import GhostRockSource = require('../../server/game/GhostRockSource.js');
import ChooseAmounts = require('../../server/game/gamesteps/ChooseGRSourceAmounts.js');
import type {GhostRockHolder, GhostRockPaymentSource, GhostRockSpend, GhostRockPromptGame} from '../../server/game/types/ghostRock.js';
declare const holder: GhostRockHolder;
const source = new GhostRockSource<{amount: number}>(holder, params => params.amount > 0);
source.allowSpendingFor({amount: 2});
// @ts-expect-error Amounts are numeric.
source.allowSpendingFor({amount: '2'});
interface Player {getSpendableGhostRockSources(params: GhostRockSpend<Player>): GhostRockPaymentSource[]}
declare const player: Player;
declare const game: GhostRockPromptGame<Player>;
new ChooseAmounts(game, {player, amount: 2}, payments => payments[0].source.modifyGhostRock(payments[0].amount));
// @ts-expect-error A payment callback receives recorded amounts, not a string.
new ChooseAmounts(game, {player, amount: 2}, (payments: string) => payments);
