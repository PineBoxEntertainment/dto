import { requireDude } from '../../types/cardScripts.js';
import { requireBoardCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class Espuelas extends GoodsCard {
    static code = '15012';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => this.parent && this.parent.hasHorse(),
            effect: ability.effects.modifyInfluence(1)
        });
        this.action({
            title: 'Noon: Espuelas',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose location to move to',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: (card) => this.parent && card.isAdjacent(this.parent.gamelocation)
                },
                cardType: ['location']
            },
            actionContext: { card: this.parent, gameAction: 'moveDude ' },
            ifCondition: () => this.parent && this.parent.hasHorse(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but it fails as {2} does not have a horse', context.player, this, this.parent),
            message: context => {
                const chosenTarget = requireBoardCard(context.target);
                return this.game.addMessage('{0} uses {1} to move {2} to {3}', context.player, this, this.parent, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireBoardCard(context.target);
                this.game.resolveGameAction(GameActions.moveDude({ card: requireDude(this.parent), targetUuid: chosenTarget.uuid }), context);
            }
        });
    }
}
export = Espuelas;
