import { requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class MakeTheSmartChoice extends ActionCard {
    static code = '01109';
    setupCardAbilities() {
        this.action({
            title: 'Make the Smart Choice',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'any', participating: true },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const shootout = requireShootout(this.game);
                // "Reduce a dude's bullets by their influence."
                const influence = chosenTarget.influence;
                if (influence) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.modifyBullets(-1 * influence)
                    }));
                    this.game.addMessage('{0} uses {1} to reduce {2}\'s bullets by their influence ({3})', context.player, this, chosenTarget, influence);
                }
                // "The dude's controller may move them home booted."
                context.game.promptForYesNo(chosenTarget.controller, {
                    title: 'Send home booted?',
                    onYes: () => {
                        shootout.sendHome(chosenTarget, context)
                            .thenExecute(() => this.game.addMessage('{0} decides to {1} and sends {2} home', chosenTarget.controller, this, chosenTarget));
                    }
                });
            }
        });
    }
}
export = MakeTheSmartChoice;
