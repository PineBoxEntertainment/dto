import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class SamanthaSammyCooke extends DudeCard {
    static code = '10016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Samantha "Sammy" Cooke',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(1)
            ],
            target: {
                activePromptTitle: 'Select goods to discard',
                cardCondition: { location: 'play area', controller: 'opponent', condition: card => card.isInSameLocation(this) },
                cardType: ['goods']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                if (chosenTarget.hasKeyword('Horse')) {
                    context.player.handlePull({
                        successCondition: pulledValue => pulledValue > Number(chosenTarget.value),
                        successHandler: () => {
                            this.game.addMessage('{0} uses {1} to successfuly catch {2}', context.player, this, chosenTarget);
                            if (context.player.attach(chosenTarget, this, 'ability')) {
                                return;
                            }
                            this.game.addMessage('{0} cannot attach {1} to {2}, and is discarded', context.player, chosenTarget, this);
                        },
                        failHandler: () => {
                            this.game.addMessage('{0} uses {1} who tries to catch {2}, but fails', context.player, this, chosenTarget);
                        },
                        source: this
                    }, context);
                }
                else {
                    this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context);
                    this.game.addMessage('{0} uses {1} to discard {2}', context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = SamanthaSammyCooke;
