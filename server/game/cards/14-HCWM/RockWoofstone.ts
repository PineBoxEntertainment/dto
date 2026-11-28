import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class RockWoofstone extends DudeCard {
    static code = '22005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Rock Woofstone',
            playType: ['noon'],
            cost: ability.costs.payGhostRock(1, true),
            repeatable: true,
            actionContext: { card: this, gameAction: 'moveDude' },
            handler: context => {
                this.game.resolveGameAction(GameActions.moveDude({
                    card: this,
                    targetUuid: this.game.townsquare.uuid
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} and pays 1 GR to move him to Town Square', context.player, this);
                });
            }
        });
    }
}
export = RockWoofstone;
