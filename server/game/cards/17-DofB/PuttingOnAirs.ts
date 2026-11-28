import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions');
class PuttingOnAirs extends ActionCard {
    static code = '25052';
    setupCardAbilities() {
        this.action({
            title: 'Putting On Airs',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select your dude',
                cardCondition: { location: 'play area', controller: 'current' },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyInfluence(1),
                        ability.effects.cannotMakeCallout(),
                        ability.effects.cannotJoinPosse(this, posse => typeof posse === 'object' && posse !== null && 'isLeading' in posse && Boolean(posse.isLeading))
                    ]
                }));
                const message = '{0} uses {1} to give {2} +1 influence';
                const suffix = ' and they cannot make callouts or join the leader\'s posse';
                if (chosenTarget.bounty) {
                    this.game.promptForYesNo(context.player, {
                        title: `Do you want to remove bounty from ${chosenTarget.title} ?`,
                        onYes: player => {
                            this.game.resolveGameAction(GameActions.removeBounty({ card: chosenTarget }), context).thenExecute(() => {
                                this.game.addMessage(message + ' , remove a bounty from them' + suffix, player, this, chosenTarget);
                            });
                        },
                        onNo: player => {
                            this.game.addMessage(message + suffix, player, this, chosenTarget);
                        },
                        source: this
                    });
                }
                else {
                    this.game.addMessage(message + suffix, context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = PuttingOnAirs;
