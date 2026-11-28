import DrawCard = require('../../drawcard.js');
import { requireAbility, requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');

class GabriellePerivale extends DudeCard {
    static code = '26011';
    setupCardAbilities() {
        this.action({
            title: 'Gabrielle Perivale',
            playType: 'shootout',
            target: {
                activePromptTitle: 'Select a Mystical goods to boot.',
                cardCondition: {
                    location: 'play area',
                    condition: card => card instanceof DrawCard && card.parent === this && card.hasKeyword('mystical') && !card.booted
                },
                cardType: 'goods',
                gameAction: 'boot'
            },
            handler: context => {
                requireAbility(context).selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude to affect.',
                    waitingPromptTitle: 'Waiting for opponent select a dude.',
                    cardCondition: card => card.location === 'play area' && card.getType() === 'dude' && card.isOpposing(context.player),
                    onSelect: (_, card) => {
                        this.applyAbilityEffect(requireAbility(context), ability => ({
                            match: requireCard(card),
                            effect: [
                                ability.effects.modifyBullets(-1 * (this.bullets ?? 0)),
                                ability.effects.modifyInfluence(-1 * (this.influence ?? 0))
                            ]
                        }));
                        this.game.addMessage('{0} uses {1} to reduce {2}\'s influence and bullets.', context.player, this, card);
                        return true;
                    }
                });
            }
        });
    }
}

export = GabriellePerivale;
