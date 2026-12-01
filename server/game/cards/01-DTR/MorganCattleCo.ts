import { requireCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class MorganCattleCo extends OutfitCard {
    static code = '01003';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Morgan Cattle Co.',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot({
                    type: 'dude',
                    location: 'play area',
                    controller: 'current'
                })
            ],
            target: {
                activePromptTitle: 'Select deed to play',
                cardCondition: { location: 'hand' },
                cardType: ['deed']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const bootedDude = requireDude(context.costs.boot);
                this.game.resolveStandardAbility(StandardActions.putIntoPlayWithReduction(Number(bootedDude.influence), 0, () => {
                    if(chosenTarget.location === 'play area') {
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: bootedDude,
                            targetUuid: chosenTarget.uuid
                        })).thenExecute(() => this.game.addMessage('{0} uses {1} to put {2} into play and to move {3} there', context.player, this, chosenTarget, bootedDude));
                    }
                }), context.player, chosenTarget);
            }
        });
    }
}
export = MorganCattleCo;
