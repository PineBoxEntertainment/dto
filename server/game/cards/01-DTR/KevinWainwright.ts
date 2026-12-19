import { requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class KevinWainwright extends DudeCard {
    static code = '01011';
    setupCardAbilities() {
        this.action({
            title: 'Kevin Wainwright',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select huckster for Kevin to move to',
                cardCondition: { location: 'play area', controller: 'any', condition: card => card.hasKeyword('huckster') },
                cardType: ['dude']
            },
            actionContext: { card: this, gameAction: 'moveDude' },
            message: context => this.game.addMessage('{0} uses {1} to move him to {2}\'s location and make him a stud', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.moveDude({
                    card: this,
                    targetUuid: chosenTarget.gamelocation
                }), context).thenExecute(() => {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: this,
                        effect: ability.effects.setAsStud()
                    }));
                });
            }
        });
    }
}
export = KevinWainwright;
