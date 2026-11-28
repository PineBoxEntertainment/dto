import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class TheSpiritualSociety extends OutfitCard {
    static code = '20003';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            when: {
                onAfterHandRefill: event => this.owner.equals(event.player) &&
                    this.isControllingTownSquare()
            },
            handler: context => {
                context.player.drawCardsToHand(1, context);
                this.game.addMessage('{0} draws a card thanks to {1}', context.player, this);
            }
        });
        this.action({
            title: 'Noon: Spiritual Society',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot(card => card.location === 'play area' &&
                    isDudeCard(card) &&
                    card.controller === this.owner)
            ],
            handler: context => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude to boot',
                    waitingPromptTitle: 'Waiting for opponent to select a dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller !== this.controller &&
                        Number(card.influence) < Number(requireDude(context.costs.boot).influence) &&
                        card.isInSameLocation(requireDude(context.costs.boot))),
                    cardType: 'dude',
                    gameAction: 'boot',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} and boots {2} to boot {3}', player, this, context.costs.boot, selectedCard);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
    isControllingTownSquare() {
        let myInfluence = 0;
        let oppInfluence = 0;
        this.game.townsquare.getDudes().forEach(dude => {
            if (this.owner.equals(dude.controller)) {
                myInfluence += Number(dude.influence);
            }
            else {
                oppInfluence += Number(dude.influence);
            }
        });
        return myInfluence >= oppInfluence;
    }
}
export = TheSpiritualSociety;
