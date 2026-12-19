import BaseCard = require('../../server/game/basecard.js');
import DrawCard = require('../../server/game/drawcard.js');
import type Player = require('../../server/game/player.js');
import type {EngineCardData} from '../../server/game/types/physicalCards.js';

function cardContracts(owner: Player, data: EngineCardData, card: BaseCard, draw: DrawCard) {
    const snapshot: BaseCard = card.createSnapshot();
    const reused: DrawCard = card.createSnapshot(draw);
    const cloned: DrawCard = card.cloneBaseAttributes(draw);
    const absent: undefined = card.cloneBaseAttributes();
    card.registerEvents(['resetForRound']);
    // @ts-expect-error Event registrations must name an actual method.
    card.registerEvents(['missingEventHandler']);
    // @ts-expect-error Owners are engine participants, not a name-only record.
    new BaseCard({name: 'test'}, data);
    return {snapshot, reused, cloned, absent, owner};
}
void cardContracts;
