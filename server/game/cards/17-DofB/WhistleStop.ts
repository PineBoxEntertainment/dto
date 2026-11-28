import { requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import GameActions = require('../../GameActions');
import GoodsCard = require('../../goodscard.js');
class WhistleStop extends GoodsCard {
    static code = '25042';
    setupCardAbilities() {
        this.action({
            title: 'Whisle Stop',
            playType: ['shootout'],
            message: context => this.game.addMessage('{0} uses {1} and discards it to give -1 bullets to opposing dudes', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.discardCard({ card: this }), context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    targetController: 'opponent',
                    match: card => isDudeCard(card) && card.isOpposing(context.player),
                    effect: [
                        ability.effects.modifyBullets(-1)
                    ]
                }));
                context.player.pull((pulledCard, pulledValue, pulledSuit) => {
                    if (pulledSuit.toLowerCase() === 'clubs') {
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            targetController: 'current',
                            match: card => isDudeCard(card) && card.isParticipating() && card.controller.equals(this.controller),
                            effect: [
                                ability.effects.modifyBullets(-1)
                            ]
                        }));
                        this.game.addMessage('{0} gives -1 bullets penalty to their dudes because {1} fails', context.player, this);
                    }
                }, true, { context });
            }
        });
    }
}
export = WhistleStop;
