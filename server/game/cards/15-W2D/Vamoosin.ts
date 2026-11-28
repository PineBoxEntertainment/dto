import { requireDude, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
class Vamoosin extends ActionCard {
    static code = '23056';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Vamoosin\'',
            playType: ['shootout'],
            cost: ability.costs.payGhostRock(context => Number(requireDude(context.target).influence), false, context => this.minInfWanted()),
            target: {
                activePromptTitle: 'Choose dude to send home',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    participating: true,
                    wanted: true,
                    condition: (card, context) => Number(requireDude(card).influence) <= context.player.getSpendableGhostRock({
                        activePlayer: context.player,
                        context
                    })
                },
                cardType: ['dude'],
                gameAction: 'sendHome'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                requireShootout(this.game).sendHome(chosenTarget, context, { needToBoot: false })
                    .thenExecute(() => this.game.addMessage('{0} uses {1} and pays {2} GR to send {3} home', context.player, this, chosenTarget.influence, chosenTarget));
            }
        });
    }
    minInfWanted() {
        if (!this.game.shootout) {
            return 0;
        }
        return this.game.shootout.getParticipants().reduce((minInf, dude) => {
            if (!dude.isWanted() || Number(dude.influence) > minInf) {
                return minInf;
            }
            return Number(dude.influence);
        }, 999);
    }
}
export = Vamoosin;
