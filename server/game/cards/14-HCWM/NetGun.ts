import { requireDude, requireAbility, requirePull } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class NetGun extends GoodsCard {
    static code = '22041';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Net Gun',
            playType: ['shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.pull()
            ],
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const dudeMDRating = requireDude(this.parent).getSkillRating('mad scientist') || 0;
                if (Number(requirePull(context).pulledValue) + dudeMDRating >= Number(chosenTarget.value)) {
                    this.game.resolveGameAction(GameActions.discardCard({ card: this }), context).thenExecute(() => {
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: chosenTarget,
                            effect: ability.effects.setAsDraw()
                        }));
                        this.game.addMessage('{0} uses {1} and discards it to make {2} a draw', context.player, this, chosenTarget);
                    });
                }
                else {
                    this.game.addMessage('{0} uses {1} but it misses the {2}', context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = NetGun;
