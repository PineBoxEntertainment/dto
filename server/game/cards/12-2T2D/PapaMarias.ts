import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class PapaMarias extends DudeCard {
    static code = '20014';
    setupCardAbilities() {
        this.action({
            title: 'Papa Marias',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose your unbooted huckster',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.hasKeyword('huckster') && !card.booted && card.locationCard !== this.locationCard)
                },
                cardType: ['dude']
            },
            handler: context => {
                context.player.pullForSkill(7, 'huckster', {
                    successHandler: context => {
                        const chosenTarget = requireDude(context.target);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: this.gamelocation
                        }));
                        this.game.addMessage('{0} uses {1} to move {2} to {1}\'s location', context.player, this, chosenTarget);
                    },
                    pullingDude: this,
                    source: this
                }, context);
            }
        });
    }
}
export = PapaMarias;
