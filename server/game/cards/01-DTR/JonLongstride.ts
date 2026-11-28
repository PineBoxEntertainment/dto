import { requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import DrawCard = require('../../drawcard.js');
class JonLongstride extends DudeCard {
    static code = '01029';
    setupCardAbilities() {
        this.action({
            title: 'Jon Longstride',
            playType: 'noon',
            target: {
                activePromptTitle: 'Choose horse',
                cardCondition: { location: 'play area', condition: card => card instanceof DrawCard && card.parent === this && card.hasKeyword('Horse') && card.booted },
                cardType: ['goods'],
                autoSelect: true
            },
            message: context => this.game.addMessage('{0} uses {1}\'s ability to unboot {1}\'s Horse', context.player, this),
            handler: (context) => {
                const chosenTarget = requireCard(context.target);
                chosenTarget.resetAbilities();
                this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = JonLongstride;
