import DrawCard = require('../../drawcard.js');
import { requireCard } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');
class StokersSabre extends GoodsCard {
    static code = '08014';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { useMeleeEffect: true });
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: ability.effects.modifyValue(3)
        });
        this.action({
            title: 'Stoker\'s Sabre',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose spell',
                cardCondition: {
                    location: 'play area',
                    condition: card => card instanceof DrawCard && card.parent === this.parent && card.booted
                },
                cardType: ['spell']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to refresh {2}\'s {3}', context.player, this, chosenTarget.parent, chosenTarget);
            },
            handler: (context) => {
                const chosenTarget = requireCard(context.target);
                chosenTarget.resetAbilities();
                this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = StokersSabre;
