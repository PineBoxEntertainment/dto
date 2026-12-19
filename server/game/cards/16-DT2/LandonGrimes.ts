import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class LandonGrimes extends DudeCard {
    static code = '24039';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Landon Grimes',
            playType: ['shootout:join'],
            ifCondition: () => this.isParticipating(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but it fails because he is not in your posse', context.player, this),
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: false,
                    condition: card => isDudeCard(card) && (card.hasOneOfKeywords(['huckster', 'abomination']))
                },
                cardType: ['dude'],
                gameAction: 'joinPosse'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to move {2} into posse', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.joinPosse({ card: chosenTarget }), context);
            }
        });
    }
}
export = LandonGrimes;
