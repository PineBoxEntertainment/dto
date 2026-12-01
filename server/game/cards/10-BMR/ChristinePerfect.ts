
import type { ScriptContext } from '../../types/cardScripts.js';
import { requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class ChristinePerfect extends DudeCard {
    static code = '18014';
    setupCardAbilities() {
        this.action({
            title: 'Christine Perfect',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: (card, context) => this.isOpposingDudeWithHighestGrit(card, context)
                },
                cardType: ['dude']
            },
            actionContext: { card: this, gameAction: 'moveDude' },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} moves {1} to {2}\'s location and reduces their value by 5', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);

                this.game.resolveGameAction(GameActions.moveDude({
                    card: this,
                    targetUuid: chosenTarget.gamelocation
                }), context).thenExecute(() => {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: [
                            ability.effects.modifyValue(-5)
                        ]
                    }));
                });
            }
        });
    }

    isOpposingDudeWithHighestGrit(candidate: unknown, context: ScriptContext) {
        if(!(candidate instanceof DudeCard)) {
            return false;
        }
        const dude = candidate;
        const opponentsDudes = this.game.getDudesInPlay(dude.controller);
        const highestGrit = opponentsDudes.reduce((highestGrit, dude) => {
            return Math.max(Number(dude.getGrit(context)), highestGrit);
        }, 0);
        return opponentsDudes.filter(dude => dude.getGrit(context) === highestGrit).includes(dude);
    }
}

export = ChristinePerfect;
