import { requireDude, requireOpponent, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class TakinCover extends ActionCard {
    static code = '22053';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Takin\' Cover',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: { location: 'play area', controller: 'current', participating: true },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to give {2} -1 bullets and they cannot be chosen as casualty ' +
                    'unless {0} loses this shootout round by 3 or more ranks', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(-1)
                }));
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutRoundFinished: () => true
                    },
                    match: chosenTarget,
                    effect: ability.effects.cannotBeChosenAsCasualty(this, card => requireOpponent(requireDude(card).controller).getTotalRank() - requireDude(card).controller.getTotalRank() < 3)
                }));
            }
        });
    }
}
export = TakinCover;
