import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class ReadyFerAnythin extends ActionCard {
    static code = '25053';
    setupCardAbilities() {
        this.action({
            title: 'Ready Fer Anythin\'',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select your dude',
                cardCondition: { location: 'play area', controller: 'current' },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                let suffix = '';
                if (chosenTarget.hasSidekick()) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.modifyInfluence(1)
                    }));
                    suffix += ' and gives them +1 influence';
                }
                if (chosenTarget.hasWeapon()) {
                    context.player.drawCardsToHand(1, context);
                    suffix += (suffix ? ' and ' : ', ') + 'draws a card';
                }
                if (chosenTarget.hasAttire()) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.setAsStud()
                    }));
                    suffix += (suffix ? ' and ' : ', ') + 'makes them a stud';
                }
                if (chosenTarget.hasHorse()) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.modifyBullets(1)
                    }));
                    suffix += (suffix ? ' and ' : ', ') + 'gives them +1 bullets';
                }
                this.game.addMessage('{0} uses {1} to prepare {2}' + suffix, context.player, this, chosenTarget);
            }
        });
    }
}
export = ReadyFerAnythin;
