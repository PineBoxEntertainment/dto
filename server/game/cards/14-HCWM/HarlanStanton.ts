import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class HarlanStanton extends DudeCard {
    static code = '22009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.locationCard && this.locationCard.hasKeyword('ranch'),
            match: this,
            effect: ability.effects.setAsStud()
        });
        this.action({
            title: 'Shootout: Harlan Stanton',
            playType: ['shootout:join'],
            actionContext: { card: this, gameAction: 'joinPosse' },
            ifCondition: () => this.game.getShootoutLocationCard().hasKeyword('ranch'),
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but it does not have any effect because shootout is not at Ranch', context.player, this),
            message: context => this.game.addMessage('{0} uses {1} to join him to posse', context.player, this),
            handler: context => {
                this.game.resolveGameAction(GameActions.joinPosse({ card: this }), context);
            }
        });
    }
}
export = HarlanStanton;
