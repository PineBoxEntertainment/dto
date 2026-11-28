import { requireContext, requireCard, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class JessicaPatchett extends DudeCard {
    static code = '24090';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            targetController: 'current',
            condition: () => this.controller.getFaction() === Factions.Outlaws,
            effect: ability.effects.reduceSelfCost('any', () => this.getNumOfWantedDudes())
        });
        this.job({
            title: 'Noon: Jessica Patchett',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Mark a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (this.isDudeWithHighestBullets(card))
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext);
                if (job.mark.location === 'play area') {
                    this.game.resolveGameAction(GameActions.aceCard({ card: requireCard(job.mark) }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to ace {2}', context.player, this, context.target);
                    });
                }
            }
        });
    }
    getNumOfWantedDudes() {
        return this.controller.cardsInPlay.reduce((num, card) => {
            if (isDudeCard(card) && card.isWanted()) {
                return num + 1;
            }
            return num;
        }, 0);
    }
    isDudeWithHighestBullets(dude: DudeCard) {
        const oppCards = this.controller.getOpponent().cardsInPlay;
        let highestBullets = 0;
        const highestBulletsDudes = oppCards.reduce((result, card) => {
            if (isDudeCard(card)) {
                if (Number(card.bullets) > highestBullets) {
                    highestBullets = Number(card.bullets);
                    result = [card];
                }
                else if (card.bullets === highestBullets) {
                    result.push(card);
                }
            }
            return result;
        }, [] as DudeCard[]);
        return highestBulletsDudes.includes(dude);
    }
}
export = JessicaPatchett;
