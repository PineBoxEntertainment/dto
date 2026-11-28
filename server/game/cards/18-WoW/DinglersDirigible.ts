import { requireBoardCard, requireCards, requireDudes } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');

class DinglersDirigible extends GoodsCard {
    static code = '26044';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Dingler\'s Dirigible',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose location to move to.',
                cardCondition: {
                    location: 'play area',
                    condition: card => card.gamelocation !== this.gamelocation
                },
                cardType: 'location'
            },
            handler: context => {
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select dudes at your location.',
                    waitingPromptTitle: 'Waiting for opponent to select dudes to move.',
                    multiSelect: true,
                    numCards: 0,
                    cardCondition: card => card.controller === context.player && card.gamelocation === this.gamelocation,
                    cardType: 'dude',
                    onSelect: (player, cards) => {
                        const moveAction = GameActions.simultaneously(
                            requireDudes(cards).map(card => GameActions.moveDude({
                                card: card,
                                targetUuid: requireBoardCard(context.target).gamelocation
                            }))
                        );
                        this.game.resolveGameAction(moveAction).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to move {2} to {3}.', player, this, cards, context.target);
                            context.player.pull((_c, _v, pullSuit) => {
                                if(pullSuit === 'Clubs') {
                                    const bootAction = GameActions.simultaneously(
                                        requireCards(cards).map(card => GameActions.bootCard({ card: card }))
                                    );
                                    this.game.resolveGameAction(bootAction).thenExecute(() => {
                                        this.game.addMessage('{0} pulled a club and boots all the dudes.', this);
                                    });
                                }
                            }, true);
                        });
                        return true;
                    }
                });
            }
        });
    }
}

export = DinglersDirigible;
