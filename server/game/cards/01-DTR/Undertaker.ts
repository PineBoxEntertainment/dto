import { isDudeCard } from '../../types/physicalCards.js';
import DeedCard = require('../../deedcard.js');
class Undertaker extends DeedCard {
    static code = '01076';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onCardAced: event => isDudeCard(event.card) && event.originalLocation === 'play area'
            },
            message: context => this.game.addMessage('{0} gains 2 GR thanks to the {1}', context.player, this),
            handler: () => {
                this.controller.modifyGhostRock(2);
            }
        });
    }
}
export = Undertaker;
