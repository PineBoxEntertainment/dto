import DrawCard = require('../../server/game/drawcard.js');
import type Player = require('../../server/game/player.js');
import type {NumericStat} from '../../server/game/types/physicalCards.js';

function drawContracts(card: DrawCard, player: Player) {
    const snapshot: DrawCard = card.createSnapshot();
    const upkeep: NumericStat = card.upkeep;
    const flag: boolean | null | undefined = card.cannotFlee();
    card.attachmentRestriction({type: 'dude', condition: (target, context) => target.controller === context.player});
    card.moveTo('play area', true, snapshot);
    card.playCard(player, 'shoppin');
    // @ts-expect-error Attachment parents must be physical cards.
    card.moveTo('play area', true, {uuid: 'parent'});
    // @ts-expect-error Playing types must use an engine identifier.
    card.playCard(player, 'shop');
    return {snapshot, upkeep, flag};
}
void drawContracts;
