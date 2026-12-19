import { requireDude, requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class IronMole extends GoodsCard {
    static code = '22040';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => this.locationCard && this.locationCard.isOutOfTown(),
            match: card => card.uuid === this.gamelocation,
            effect: ability.effects.modifyProduction(1)
        });
        this.action({
            title: 'Noon: Move to Out of Town',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select Out of Town deed',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card.isOutOfTown()
                },
                cardType: ['deed']
            },
            actionContext: { card: this.parent, gameAction: 'moveDude' },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to move {2} to {3}', context.player, this, this.parent, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.moveDude({ card: requireDude(this.parent), targetUuid: chosenTarget.uuid }), context);
            }
        });
        this.action({
            title: 'Shootout: Join Posse',
            playType: ['shootout:join'],
            cost: ability.costs.bootSelf(),
            ifCondition: () => this.locationCard && this.locationCard.isOutOfTown(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but it fails because {2} is not out of town', context.player, this, this.parent),
            actionContext: { card: this.parent, gameAction: 'joinPosse' },
            message: context => this.game.addMessage('{0} uses {1} to join {2} to posse', context.player, this, this.parent),
            handler: context => {
                this.game.resolveGameAction(GameActions.joinPosse({ card: requireDude(this.parent) }), context);
            }
        });
    }
}
export = IronMole;
