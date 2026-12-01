import { requireCard } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class DrewBeauman extends DudeCard {
    static code = '04004';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDrawHandsRevealed: () => this.controller.getOpponent().isCheatin() &&
                    !this.controller.isCheatin() &&
                    this.isInControlledLocation() &&
                    this.controller.hand.find(card => card.hasKeyword('gadget'))
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select a gadget',
                    waitingPromptTitle: 'Waiting for opponent to select gadget',
                    cardCondition: card => card.location === 'hand' &&
                        card.controller === this.controller &&
                        card.hasKeyword('gadget'),
                    cardType: 'goods',
                    onSelect: (player, card) => {
                        const selectedCard = requireCard(card);
                        this.lastingEffect(resolvedAbility, ability => ({
                            until: {
                                onDrewBeaumanFinished: () => true
                            },
                            match: selectedCard,
                            targetLocation: 'hand',
                            effect: ability.effects.canBeInventedWithoutBooting()
                        }));
                        this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                            playType: 'ability',
                            abilitySourceType: 'card',
                            scientist: this
                        }, () => {
                            this.game.addMessage('{0} invents {1} without booting thanks to {2}', player, selectedCard, this);
                        }), player, selectedCard);
                        this.game.queueSimpleStep(() => {
                            this.game.raiseEvent('onDrewBeaumanFinished');
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = DrewBeauman;
