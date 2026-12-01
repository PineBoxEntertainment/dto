import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class Carmilla extends DudeCard {
    static code = '25027';
    setupCardAbilities() {
        this.action({
            title: 'Title',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select dude to boot',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (card.isInSameLocation(this))
                },
                cardType: ['dude'],
                gameAction: 'boot'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                context.player.pullForSkill(chosenTarget.getGrit(), 'huckster', {
                    successHandler: context => {
                        const chosenTarget = requireDude(context.target);
                        this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget));
                    },
                    failHandler: context => {
                        this.game.resolveGameAction(GameActions.bootCard({ card: this }), context).thenExecute(() => this.game.addMessage('{0} uses {1}, but has to boot herself due to failed pull', context.player, this));
                    },
                    pullingDude: this,
                    source: this
                }, context);
            }
        });
    }
}
export = Carmilla;
