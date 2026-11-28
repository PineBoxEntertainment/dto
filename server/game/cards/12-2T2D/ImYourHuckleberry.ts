import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class ImYourHuckleberry extends ActionCard {
    static code = '20053';
    setupCardAbilities() {
        this.action({
            title: 'I\'m Your Huckleberry',
            playType: ['cheatin resolution'],
            target: {
                choosingPlayer: 'thisIfLegal',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: 'dude'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to take control of {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.takeControl(context.player)
                }));
                this.game.once('onShootoutPhaseFinished', () => {
                    if (chosenTarget.location === 'play area') {
                        this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context).thenExecute(() => {
                            this.game.addMessage('{0} is sending {1} home booted due to {2}', context.player, chosenTarget, this);
                        });
                    }
                });
            }
        });
    }
}
export = ImYourHuckleberry;
