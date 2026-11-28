import { requireDude, requireBoardCard, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class MechanicalHorse extends GoodsCard {
    static code = '01094';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Move dude',
            playType: ['noon'],
            cost: ability.costs.payGhostRock(2),
            repeatable: true,
            target: { cardType: 'location' },
            actionContext: { card: this.parent, gameAction: 'moveDude' },
            message: context => {
                const attachedDude = requireDude(this.parent);
                return this.game.addMessage('{0} uses {1} to move {2} to {3}', context.player, this, attachedDude, context.target);
            },
            handler: context => {
                const chosenTarget = requireBoardCard(context.target);
                const attachedDude = requireDude(this.parent);
                this.game.resolveGameAction(GameActions.moveDude({ card: attachedDude, targetUuid: chosenTarget.uuid }), context);
            }
        });
        this.reaction({
            title: 'React: Prevent booting',
            when: {
                onDudeJoiningPosse: event => event.card === this.parent &&
                    event.card.requirementsToJoinPosse().needToBoot
            },
            cost: ability.costs.bootSelf(),
            message: context => {
                const attachedDude = requireDude(this.parent);
                return this.game.addMessage('{0} uses {1} to prevent {2} from booting when joining posse', context.player, this, attachedDude);
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                const attachedDude = requireDude(this.parent);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutPossesGathered: () => true,
                        onShootoutPhaseFinished: () => true
                    },
                    match: attachedDude,
                    effect: ability.effects.canJoinWithoutBooting()
                }));
            }
        });
    }
}
export = MechanicalHorse;
