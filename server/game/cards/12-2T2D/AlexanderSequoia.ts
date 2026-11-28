import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class AlexanderSequoia extends DudeCard {
    static code = '20010';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isInTownSquare(),
            effect: ability.effects.modifyNightfallDiscard(1)
        });
        this.action({
            title: 'Noon: Unboot Alexander Sequoia',
            playType: 'noon',
            ifCondition: () => this.isInTownSquare(),
            ifFailMessage: context => {
                this.game.addMessage('{0} uses {1}\'s ability but {1} does not unboot because he is not in town square', context.player, this);
            },
            // The top-level cardCondition was ignored; preserve the existing gating.
            actionContext: { card: this, gameAction: 'unboot' },
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: this }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to unboot himself', context.player, this);
                });
            }
        });
    }
}
export = AlexanderSequoia;
