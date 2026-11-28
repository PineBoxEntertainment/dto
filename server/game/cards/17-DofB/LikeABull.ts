import { requireOpponent, requireCard, requireAbility, requireShootout } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext, ScriptReactionContext } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import GameActions = require('../../GameActions/index.js');
import NullCard = require('../../nullcard.js');
class LikeABull extends ActionCard {
    static code = '25049';
    setupCardAbilities() {
        this.action({
            title: 'Cheatin\': Like a Bull...',
            playType: ['cheatin resolution'],
            handler: context => {
                if (context.player.getSpendableGhostRock() > 0 || context.player.hand.length > 0) {
                    this.game.promptWithMenu(requireOpponent(context.player), this, {
                        activePrompt: {
                            menuTitle: 'Choose one',
                            buttons: [
                                { text: 'Pay 1 Ghost Rock', method: 'payGR', disabled: context.player.getSpendableGhostRock() <= 0 },
                                { text: 'Discard random card', method: 'discardCard', disabled: context.player.hand.length === 0 }
                            ],
                            promptTitle: this.title
                        },
                        source: this
                    });
                }
                else {
                    this.game.addMessage('{0} uses {1}, but {2} is completely broke and cannot pay nor discard a card', context.player, this, context.player.getOpponent());
                }
                if (this.game.shootout) {
                    this.game.resolveGameAction(GameActions.decreaseCasualties({ player: context.player, amount: 1 }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to decrease their casualties by 1', context.player, this);
                    });
                }
            }
        });
        this.action({
            title: 'Resolution: Like a Bull...',
            playType: ['resolution'],
            ifCondition: () => this.game.shootout && this.game.getShootoutLocationCard().getType() === 'deed',
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but it fails because shootout does not take place at a deed', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                const deedCard = requireCard(this.game.getShootoutLocationCard());
                this.game.resolveGameAction(GameActions.bootCard({ card: deedCard }), context);
                this.untilEndOfPhase(resolvedAbility, ability => ({
                    condition: () => true,
                    match: deedCard,
                    effect: [
                        ability.effects.setProduction(0),
                        ability.effects.setControl(0)
                    ]
                }), PhaseNames.Upkeep);
                this.game.addMessage('{0} uses {1} to boot {2} and it does not provide control points or production until after the next Upkeep phase', context.player, this, deedCard);
            }
        });
    }
    payGR(player: Player) {
        player.modifyGhostRock(-1);
        this.game.addMessage('{0} uses {1} to force {2} to pay 1 GR', player, this, player.getOpponent());
        return true;
    }
    discardCard(player: Player) {
        player.discardAtRandom(1, discarded => this.game.addMessage('{0} uses {1} to force {2} to discard {3}', player, this, player.getOpponent(), discarded), false);
        return true;
    }
}
export = LikeABull;
