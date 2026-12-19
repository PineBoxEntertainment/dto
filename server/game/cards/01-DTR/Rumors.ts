import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import type DudeCard = require('../../dudecard.js');
class Rumors extends ActionCard {
    static code = '01128';
    setupCardAbilities() {
        this.action({
            title: 'Rumors',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'any' },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to bad-mouth {2} and give them -1 influence while not at home', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    targetController: 'any',
                    condition: () => !this.game.isHome(chosenTarget.gamelocation, chosenTarget.controller),
                    match: (card: DudeCard) => card.equals(chosenTarget),
                    effect: ability.effects.modifyInfluence(-1)
                }));
            }
        });
    }
}
export = Rumors;
