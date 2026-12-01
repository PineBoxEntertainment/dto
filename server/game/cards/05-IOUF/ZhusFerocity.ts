import TechniqueCard = require('../../techniquecard.js');
import DudeCard = require('../../dudecard.js');

class ZhusFerocity extends TechniqueCard {
    static code = '09037';
    declare comboTarget?: DudeCard;
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Zhu\'s Ferocity',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            combo: context => {
                if(!this.comboTarget) {
                    return false;
                }
                return Number(context.kfDude.bullets) > Number(this.comboTarget.bullets);
            },
            onSuccess: context => {
                if(!(context.target instanceof DudeCard) || !context.ability) {
                    return;
                }
                const target = context.target;
                this.comboTarget = target;
                this.applyAbilityEffect(context.ability, ability => ({
                    match: context.kfDude,
                    effect: ability.effects.modifyBullets(1)
                }));
                this.applyAbilityEffect(context.ability, ability => ({
                    match: target,
                    effect: ability.effects.modifyBullets(-1)
                }));
                this.game.addMessage('{0} uses {1} to give {2} -1 bullet and {3} +1 bullet',
                    context.player, this, context.target, context.kfDude);
                return true;
            }
        });
    }
}

export = ZhusFerocity;
