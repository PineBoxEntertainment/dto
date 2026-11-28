import { findOpponent, requireOpponent, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class JackMcCall extends DudeCard {
    static code = '23023';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Jack McCall',
            playType: ['shootout'],
            ifCondition: context => {
                if (!this.game.shootout) {
                    return false;
                }
                return this.game.shootout.getPosseSize(context.player) > (findOpponent(context.player) ? this.game.shootout.getPosseSize(requireOpponent(context.player)) : 0);
            },
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but nothing happens because he is a coward and his posse does not have more dudes', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.addBounty({ card: this }), context).thenExecute(() => {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: this,
                        effect: ability.effects.setAsStud()
                    }));
                });
                this.game.addMessage('{0} uses {1} and gives him +1 bounty to make him a stud', context.player, this);
            }
        });
    }
}
export = JackMcCall;
