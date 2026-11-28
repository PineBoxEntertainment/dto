import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class MourningMist extends DudeCard {
    static code = '23010';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Mourning Mist',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.aceSelf()
            ],
            target: {
                activePromptTitle: 'Choose a dude to boot',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (card.isNearby(this.gamelocation))
                },
                cardType: ['dude'],
                gameAction: 'boot'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} aces {1} to boot {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = MourningMist;
