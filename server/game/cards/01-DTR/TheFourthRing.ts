import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class TheFourthRing extends OutfitCard {
    static code = '01001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: The Fourth Ring',
            triggerBefore: true,
            when: {
                onPullSuccess: event => event.pullingDude && event.source &&
                    event.pullingDude.controller === this.controller &&
                    !event.pullingDude.isAtHome() &&
                    event.source.getType() === 'spell'
            },
            cost: [ability.costs.bootSelf()],
            handler: context => {
                this.game.promptForYesNo(context.player, {
                    title: 'Do you want to discard a card to gain 1 GR and draw a card?',
                    onYes: () => {
                        context.player.discardFromHand(1, discarded => {
                            this.game.resolveGameAction(GameActions.drawCards({ player: context.player, amount: 1 }), context).thenExecute(() => {
                                context.player.modifyGhostRock(1);
                                this.game.addMessage('{0} uses {1} to discard {2} to draw a card and gains 1 GR', context.player, this, discarded[0]);
                            });
                        }, { title: this.title });
                    }
                });
            }
        });
    }
}
export = TheFourthRing;
