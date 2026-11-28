import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class WarPaint extends ActionCard {
    static code = '01116';
    setupCardAbilities() {
        this.action({
            title: 'War Paint',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select your dude who applies war paint',
                cardCondition: { location: 'play area', controller: 'current' },
                cardType: ['dude'],
                gameAction: ['increaseBullets']
            },
            message: context => this.game.addMessage('{0} uses {1} to give {2} +2 bullets', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(2)
                }));
            }
        });
    }
}
export = WarPaint;
