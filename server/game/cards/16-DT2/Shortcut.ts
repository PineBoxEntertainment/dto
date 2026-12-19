import { requireShootout, requireDude, requireBoardCard, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions');
class Shortcut extends ActionCard {
    static code = '24243';
    setupCardAbilities() {
        this.action({
            title: 'Noon: Move dude',
            playType: ['noon'],
            targets: {
                dudeToMove: {
                    activePromptTitle: 'Choose your dude',
                    cardCondition: { location: 'play area', controller: 'current', booted: false },
                    cardType: ['dude'],
                    gameAction: 'moveDude'
                },
                destination: { cardType: 'location' }
            },
            message: context => this.game.addMessage('{0} uses {1} to move {2} to {3}', context.player, this, requireDude(context.targets.getTarget('dudeToMove')), requireBoardCard(context.targets.getTarget('destination'))),
            handler: context => {
                this.game.resolveGameAction(GameActions.moveDude({
                    card: requireDude(context.targets.getTarget('dudeToMove')),
                    targetUuid: requireBoardCard(context.targets.getTarget('destination')).uuid
                }), context);
            }
        });
        this.reaction({
            title: 'React: Prevent booting',
            when: {
                onDudeJoiningPosse: event => event.card.controller === this.owner &&
                    event.card.isAdjacent(requireShootout(this.game).shootoutLocation?.uuid ?? '') &&
                    event.card.requirementsToJoinPosse().needToBoot
            },
            message: context => this.game.addMessage('{0} uses {1} to prevent {2} from booting when joining posse', context.player, this, context.event.card),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutPossesGathered: () => true,
                        onShootoutPhaseFinished: () => true
                    },
                    match: requireDude(context.event.card),
                    effect: ability.effects.canJoinWithoutBooting()
                }));
            }
        });
    }
}
export = Shortcut;
