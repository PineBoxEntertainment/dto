import { requireDude, requireOpponent } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
import type DrawCard = require('../../drawcard.js');

class SteelSwarm extends GoodsCard {
    static code = '26039';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Cheatin\' Resolution: Boot opposing dudes',
            playType: 'cheatin resolution',
            cost: ability.costs.bootSelf(),
            handler: context => {
                const opponent = requireOpponent(context.player);
                const shootout = this.game.shootout;
                const afterOpponent = () => {
                    if(!shootout || this.game.shootout !== shootout) {
                        return;
                    }
                    this.game.resolveGameAction(GameActions.decreaseCasualties({player: context.player, amount: 2}), context);
                    this.game.promptForSelect(context.player, {
                        activePromptTitle: 'Choose an opposing dude to boot',
                        cardType: 'dude',
                        gameAction: 'boot',
                        cardCondition: {location: 'play area', controller: 'opponent', participating: true},
                        onSelect: (_player, card) => {
                            this.game.resolveGameAction(GameActions.bootCard({card: requireDude(card)}), context);
                            return true;
                        },
                        source: this
                    });
                };
                const canBoot = (card: DrawCard) => isDudeCard(card) && card.controller === opponent &&
                    GameActions.bootCard({card}).allow(context);
                this.game.promptForSelect(opponent, {
                    activePromptTitle: 'Choose one of your dudes to boot',
                    cardType: 'dude',
                    cardCondition: card => isDudeCard(card) && canBoot(card),
                    onSelect: (_player, card) => {
                        this.game.resolveGameAction(GameActions.bootCard({card: requireDude(card)}), context);
                        this.game.queueSimpleStep(afterOpponent);
                        return true;
                    },
                    onCancel: () => {
                        if(opponent.cardsInPlay.some(canBoot)) {
                            return false;
                        }
                        afterOpponent();
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = SteelSwarm;
