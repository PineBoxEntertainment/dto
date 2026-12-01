import DrawCard = require('../../drawcard.js');
import { requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class SteeleArcherExp1 extends DudeCard {
    static code = '08008';
    setupCardAbilities() {
        this.action({
            title: 'Steele Archer (Exp.1)',
            playType: 'noon',
            target: {
                activePromptTitle: 'Choose hex',
                cardCondition: {
                    location: 'play area',
                    condition: card => card instanceof DrawCard && card.parent && card.isNearby(this.gamelocation) && card.hasKeyword('hex') && card.booted
                },
                cardType: ['spell']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to refresh {2}\'s {3}', context.player, this, chosenTarget.parent, chosenTarget);
            },
            handler: (context) => {
                const chosenTarget = requireCard(context.target);
                chosenTarget.resetAbilities();
                this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = SteeleArcherExp1;
