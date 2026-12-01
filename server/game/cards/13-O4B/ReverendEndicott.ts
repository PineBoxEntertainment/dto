import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class ReverendEndicott extends DudeCard {
    static code = '21024';
    setupCardAbilities() {
        this.reaction({
            title: 'React: Reverend Endicott',
            when: {
                onCardAttached: event => event.target === this &&
                    event.attachment.hasKeyword('miracle')
            },
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (Number(card.influence) < this.getAttachmentsByKeywords(['miracle']).length)
                },
                cardType: ['dude'],
                gameAction: 'addBounty'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to give 1 bounty to {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.addBounty({ card: chosenTarget }), context);
            }
        });
    }
}
export = ReverendEndicott;
