import { requireBoardCard, requireDudes } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');
import type DudeCard = require('../../dudecard.js');

class DinglersDirigible extends GoodsCard {
    static code = '26044';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Transport your dudes',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose another location',
                cardType: ['deed', 'outfit', 'townsquare'],
                cardCondition: card => card.isLocationCard() && card.uuid !== this.gamelocation
            },
            handler: context => {
                const origin = this.gamelocation;
                const destination = requireBoardCard(context.target);
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Choose any number of your dudes here',
                    cardType: 'dude',
                    multiSelect: true,
                    numCards: 0,
                    gameAction: 'moveDude',
                    cardCondition: {location: 'play area', controller: 'current', condition: card => card.gamelocation === origin},
                    onSelect: (player, cards) => {
                        const moved: DudeCard[] = [];
                        const moves = requireDudes(cards).map(card => GameActions.moveDude({
                            card, targetUuid: destination.uuid
                        }).thenExecute(() => {
                            if(card.gamelocation === destination.uuid) {
                                moved.push(card);
                            }
                        }));
                        this.game.resolveGameAction(GameActions.simultaneously(moves), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to move {2} to {3}.', player, this, moved, destination);
                            player.pull((pulled, _value, suit) => {
                                player.handlePulledCard(pulled);
                                if(suit === 'Clubs') {
                                    this.game.resolveGameAction(GameActions.simultaneously(moved.map(card =>
                                        GameActions.bootCard({card}))), context);
                                }
                            }, true);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = DinglersDirigible;
