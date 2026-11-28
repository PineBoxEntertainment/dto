import { requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class AutoRevolver extends GoodsCard {
    static code = '01089';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.parent && this.parent.isParticipating(),
            match: player => player === this.controller,
            effect: [
                ability.effects.addRedrawBonus(1)
            ]
        });
        this.playAction({
            title: 'Shootout play: Equip',
            condition: () => !!this.game.shootout,
            cost: ability.costs.payReduceableGRCost(),
            playType: 'shootout',
            target: {
                activePromptTitle: 'Select dude to be equipped',
                cardCondition: card => card.location === 'play area' && isDudeCard(card) && card.isParticipating() &&
                    card.controller === this.controller
            },
            message: context => this.game.addMessage('{0} plays {1} and gives it to {2}', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.putIntoPlay({
                    card: this,
                    player: context.player,
                    params: {
                        playingType: 'ability',
                        targetParent: chosenTarget,
                        context: context
                    }
                }));
            }
        });
    }
}
export = AutoRevolver;
