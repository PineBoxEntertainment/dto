import { requireCard } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');
class DevilsSixGun extends GoodsCard {
    static code = '19029';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { providesStudBonus: true });
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Devil\'s Six Gun',
            cost: ability.costs.bootSelf(),
            playType: 'cheatin resolution',
            handler: context => {
                this.game.resolveGameAction(GameActions.search<Pick<typeof context, 'game' | 'player' | 'source'>>({
                    title: 'Select a Joker',
                    match: { condition: card => card.getType() === 'joker', location: ['draw deck', 'discard pile', 'dead pile'] },
                    numToSelect: 1,
                    message: {
                        format: '{player} uses {source} and searches for {searchTarget} to put it into their draw hand'
                    },
                    cancelMessage: {
                        format: '{player} uses {source} and searches their draw deck, discard pile and Boot Hill, but does not find a Joker'
                    },
                    handler: foundCard => {
                        const jokerCard = requireCard(foundCard);
                        if (context.player.moveCardWithContext(jokerCard, 'draw hand', context)) {
                            this.game.promptForSelect(context.player, {
                                activePromptTitle: 'Select a card from your draw hand to discard',
                                cardCondition: { location: 'draw hand', controller: 'current' },
                                onSelect: (player, cardToDiscard) => {
                                    const selectedCardToDiscard = requireCard(cardToDiscard);
                                    this.game.resolveGameAction(GameActions.discardCard({ card: selectedCardToDiscard }), context).thenExecute(() => {
                                        player.determineHandResult();
                                        this.game.addMessage('{0} uses {1} to discard a card from their draw hand. Their hand rank is now {2}', player, this, player.getTotalRank());
                                    });
                                    return true;
                                },
                                context,
                                source: this
                            });
                            this.game.before('onDrawHandDiscarded', event => {
                                event.player.moveCardWithContext(jokerCard, 'draw deck', context);
                                event.player.shuffleDrawDeck();
                                this.game.addMessage('{0} shuffles {1} back to the draw deck thanks to {2}', event.player, jokerCard, this);
                            }, true, event => event.player === context.player);
                        }
                        else {
                            this.game.addMessage('{0} uses {1}, but some effect prevents them from moving {2} to draw hand', context.player, this, jokerCard);
                        }
                    }
                }), {
                    game: this.game,
                    player: context.player,
                    source: this
                });
            }
        });
    }
}
export = DevilsSixGun;
