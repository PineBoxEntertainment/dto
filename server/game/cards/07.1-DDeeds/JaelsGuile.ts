import type Player = require('../../player.js');
import { requireContext, requireAbility, requireOpponent, requireShootout, type ScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class JaelsGuile extends GoodsCard {
    static code = '11018';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Jael\'s Guile',
            playType: ['cheatin resolution'],
            cost: ability.costs.bootSelf(),
            handler: context => {
                if (!this.game.shootout) {
                    this.game.addMessage('{0} uses {1} but it does not have any effect because this is not shootout', context.player, this);
                    return;
                }
                const jaelsGuileFunc = (player: Player, context: ScriptContext) => {
                    this.game.queueSimpleStep(() => {
                        this.useJaelsGuile(requireOpponent(player), context, 'first');
                    });
                    this.game.queueSimpleStep(() => {
                        this.useJaelsGuile(requireOpponent(player), context, 'second');
                    });
                };
                if (context.player.isCheatin()) {
                    if (requireDude(this.parent).booted) {
                        this.game.addMessage('{0} uses {1} but it does not have any effect because they are cheatin\' and {2} is booted', context.player, this, this.parent);
                        return;
                    }
                    this.game.resolveGameAction(GameActions.bootCard({ card: requireDude(this.parent) }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} and boots {2} to have {3} choose dudes to be booted or discarded', context.player, this, this.parent, requireOpponent(context.player));
                        jaelsGuileFunc(context.player, context);
                    });
                }
                else {
                    this.game.addMessage('{0} uses {1} to have {2} choose dudes to be booted or discarded', context.player, this, requireOpponent(context.player));
                    jaelsGuileFunc(context.player, context);
                }
            }
        });
    }
    useJaelsGuile(player: Player, context: ScriptContext, order: string) {
        const dudesInPosse = requireContext(requireShootout(this.game).getPosseByPlayer(player)).getDudes();
        const wantedDudes = dudesInPosse.filter(dude => dude.isWanted());
        let dudesForSelection = wantedDudes.length > 0 ? wantedDudes : dudesInPosse;
        requireAbility(context).selectAnotherTarget(player, context, {
            activePromptTitle: `Select ${order} dude to boot or discard`,
            waitingPromptTitle: 'Waiting for opponent to select dude',
            cardCondition: card => isDudeCard(card) && (dudesForSelection.includes(card)),
            cardType: 'dude',
            onSelect: (player, card) => {
                const selectedCard = requireDude(card);
                if (selectedCard.booted) {
                    this.game.resolveGameAction(GameActions.discardCard({ card: selectedCard }), context);
                    this.game.addMessage('{0} discards {1} as a result of {2}', player, selectedCard, this);
                }
                else {
                    this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context);
                    this.game.addMessage('{0} boots {1} as a result of {2}', player, selectedCard, this);
                }
                return true;
            },
            source: this
        });
    }
}
export = JaelsGuile;
