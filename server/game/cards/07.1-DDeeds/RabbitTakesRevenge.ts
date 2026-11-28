import { requireDude, requireAbility } from '../../types/cardScripts.js';
import TechniqueCard = require('../../techniquecard.js');
class RabbitTakesRevenge extends TechniqueCard {
    static code = '11023';
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Rabbit Takes Revenge',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.addMessage('{0} uses {1} to set {2} as draw and {3} as stud. Neither can leave this shootout', context.player, this, chosenTarget, context.kfDude);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.setAsDraw(),
                        ability.effects.cannotLeaveShootout()
                    ]
                }));
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: context.kfDude,
                    effect: [
                        ability.effects.setAsStud(),
                        ability.effects.cannotLeaveShootout()
                    ]
                }));
                if (Number(context.comboNumber) > 0) {
                    this.game.addMessage('{0} uses {1} as combo to boot all attachments on {2} and they must be selected as first casualty', context.player, this, chosenTarget);
                    if (chosenTarget.attachments.length > 0) {
                        context.player.bootCards(chosenTarget.attachments, context);
                    }
                    this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.selectAsFirstCasualty()
                    }));
                }
            },
        });
    }
}
export = RabbitTakesRevenge;
