import { requireOpponent, findOpponent, requireDude, requireAbility } from '../../types/cardScripts.js';
import type { ScriptContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class KeWang extends DudeCard {
    static code = '21008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Ke Wang',
            playType: ['shootout'],
            cost: ability.costs.payGhostRock(context => Number(requireDude(context.target).upkeep), true, context => this.minUpkeepInPosse(context)),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    condition: (card, context) => context.player.getSpendableGhostRock({
                        activePlayer: context.player,
                        context
                    }) >= Number(requireDude(card).upkeep)
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const bootEvent = this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(-1)
                }));
                let message = '{0} uses {1} and pays {2} GR';
                if (bootEvent.isNull()) {
                    this.game.addMessage(message + ' to give {3} -1 bullets', context.player, this, chosenTarget.upkeep, chosenTarget);
                }
                else {
                    this.game.addMessage(message + ' to boot {3} and give them -1 bullets', context.player, this, chosenTarget.upkeep, chosenTarget);
                }
            }
        });
    }
    minUpkeepInPosse(context: ScriptContext) {
        if (!this.game.shootout) {
            return 0;
        }
        const oppPosse = this.game.shootout.getPosseByPlayer(findOpponent(context.player));
        if (!oppPosse) {
            return 0;
        }
        return oppPosse.getDudes().reduce((minUpkeep, dude) => {
            if (Number(dude.upkeep) > minUpkeep) {
                return minUpkeep;
            }
            return Number(dude.upkeep);
        }, 999);
    }
}
export = KeWang;
