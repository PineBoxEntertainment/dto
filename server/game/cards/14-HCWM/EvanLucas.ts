import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
class EvanLucas extends DudeCard {
    static code = '22015';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onCardAced: event => this.isParticipating() &&
                    !this.controller.equals(event.card.controller) &&
                    isDudeCard(event.card) && event.fromPosse
            },
            message: context => this.game.addMessage('{0} gains 1 GR thanks to the {1}', context.player, this),
            handler: () => {
                this.controller.modifyGhostRock(1);
            }
        });
    }
}
export = EvanLucas;
