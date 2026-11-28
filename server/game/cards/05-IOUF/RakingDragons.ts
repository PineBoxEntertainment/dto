import { requireDude, requireAbility } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions');
import TechniqueCard = require('../../techniquecard');
class RakingDragons extends TechniqueCard {
    static code = '09038';
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Raking Dragons',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            combo: context => {
                if (!this.comboTarget) {
                    return false;
                }
                return Number(context.kfDude.value) > Number(requireDude(this.comboTarget).value);
            },
            onSuccess: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.comboTarget = chosenTarget;
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyValue(-2)
                }));
                this.game.addMessage('{0} uses {1} to boot {2} and give them -2 value', context.player, this, chosenTarget);
                return true;
            },
        });
    }
}
export = RakingDragons;
