import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class SanfordTaylor extends DudeCard {
    static code = '01039';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Sanford Taylor',
            playType: ['noon'],
            condition: () => this.isAtDeed(),
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a dude to call out',
                cardCondition: {
                    controller: 'opponent',
                    condition: card => card.canBeCalledOut() && card.gamelocation === this.gamelocation
                },
                cardType: ['dude'],
                gameAction: 'callout'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.callOut({
                    caller: this,
                    callee: chosenTarget,
                    isCardEffect: true,
                    canReject: !this.isWanted()
                }), context);
            }
        });
    }
}
export = SanfordTaylor;
