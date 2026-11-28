import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class LeonardoLeonCavallo extends DudeCard {
    static code = '03001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Leonardo Cavallo',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (card.isNearby(this.gamelocation))
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                context.player.pullForSkill(chosenTarget.value, 'huckster', {
                    successHandler: context => {
                        this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
                        });
                    },
                    pullingDude: this,
                    source: this
                }, context);
            }
        });
    }
}
export = LeonardoLeonCavallo;
