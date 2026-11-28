import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class TheStakesJustRose extends ActionCard {
    static code = '01112';
    setupCardAbilities() {
        this.action({
            title: 'The Stakes Just Rose',
            playType: 'shootout:join',
            target: {
                cardCondition: { location: 'play area', participating: false, controller: 'current' },
                cardType: 'dude',
                gameAction: 'joinPosse'
            },
            message: context => this.game.addMessage('{0} plays {1} to bring {2} into their posse and make them a stud', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.joinPosse({ card: chosenTarget }), context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.setAsStud()
                }));
            }
        });
    }
}
export = TheStakesJustRose;
