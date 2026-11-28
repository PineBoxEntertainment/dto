import {requireCard} from '../../types/cardScripts.js';
import {isDudeCard} from '../../types/physicalCards.js';
import type Player = require('../../player.js');
import type {EngineCardData} from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');

class BowieKnife extends GoodsCard {
    static code = '18027';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { useMeleeEffect: true, providesStudBonus: true });
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.playAction({
            title: 'Bowie Knife: Equip',
            cost: ability.costs.payReduceableGRCost(),
            playType: 'shootout',
            target: {
                activePromptTitle: 'Select dude to be equipped',
                cardCondition: card => card.location === 'play area' && isDudeCard(card) && card.isParticipating() &&
                    card.controller === this.controller
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} plays {1} and gives it to {2}', context.player, this, chosenTarget);
            },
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

export = BowieKnife;
