import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class AllieHensman extends DudeCard {
    static code = '01035';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Allie Hensman',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            ifCondition: () => this.isInTownSquare(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but does not gain any CP because she is not in Town Square', context.player, this),
            message: context => this.game.addMessage('{0} uses {1} to gain permanent CP', context.player, this),
            handler: () => {
                this.modifyControl(1);
            }
        });
    }
}
export = AllieHensman;
