import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class BennyMcGill extends DudeCard {
    static code = '06007';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Benny McGill',
            playType: 'noon',
            cost: ability.costs.boot({
                type: 'spell',
                condition: card => card.isHex() && card.parent === this
            }),
            target: {
                activePromptTitle: 'Select a dude to call out',
                cardCondition: {
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (card.canBeCalledOut() &&
                        card.gamelocation === this.gamelocation &&
                        Number(card.bullets) > Number(this.bullets))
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
                    canReject: false
                }), context);
            }
        });
    }
}
export = BennyMcGill;
