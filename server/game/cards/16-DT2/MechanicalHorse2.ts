import { requireDude, requireContext, requireBoardCard, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions');
import GoodsCard = require('../../goodscard');
class MechanicalHorse2 extends GoodsCard {
    static code = '24167';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Move dude',
            playType: ['noon'],
            cost: ability.costs.payGhostRock(context => requireBoardCard(context.target).isAdjacent(this.gamelocation) ? 1 : 2, false, 1),
            repeatable: true,
            target: {
                activePromptTitle: 'Choose location to move to',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: (card, context) => {
                        if (card.gamelocation === this.gamelocation) {
                            return false;
                        }
                        if (this.getGRForContext(context) === 1) {
                            return card.isAdjacent(requireDude(this.parent).gamelocation);
                        }
                        return true;
                    }
                },
                cardType: ['location']
            },
            actionContext: { card: this.parent, gameAction: 'moveDude' },
            message: context => {
                const chosenTarget = requireBoardCard(context.target);
                return this.game.addMessage('{0} uses {1} to move {2} to {3}', context.player, this, this.parent, chosenTarget.title);
            },
            handler: context => {
                const chosenTarget = requireBoardCard(context.target);
                this.game.resolveGameAction(GameActions.moveDude({ card: requireDude(this.parent), targetUuid: chosenTarget.uuid }), context);
            }
        });
        this.reaction({
            title: 'React: Prevent booting',
            when: {
                onDudeJoiningPosse: event => event.card === this.parent &&
                    requireDude(this.parent).requirementsToJoinPosse().needToBoot
            },
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to prevent {2} from booting when joining posse', context.player, this, this.parent),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutPossesGathered: () => true,
                        onShootoutPhaseFinished: () => true
                    },
                    match: requireDude(this.parent),
                    effect: ability.effects.canJoinWithoutBooting()
                }));
            }
        });
    }
    isAnyLocationAdjacent() {
        const adjLocationCards = this.game.filterCardsInPlay(card => ['deed', 'outfit'].some(type => type === card.getType()) && card.isAdjacent(this.gamelocation));
        return (adjLocationCards && adjLocationCards.length > 0) || this.game.townsquare.isAdjacent(this.gamelocation);
    }
    getGRForContext(context: ScriptContext) {
        return context.player.getSpendableGhostRock({
            player: context.player,
            playingType: 'ability',
            source: context.source,
            context: context
        });
    }
}
export = MechanicalHorse2;
