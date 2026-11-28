import { requireOpponent, requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class Taiyari extends DudeCard {
    static code = '20008';
    setupCardAbilities() {
        this.action({
            title: 'Taiyari',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: true
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const amountToPay = chosenTarget.bullets || 1;
                if (context.player.getSpendableGhostRock() >= amountToPay) {
                    this.game.transferGhostRock({
                        from: context.player,
                        to: requireOpponent(context.player),
                        amount: amountToPay
                    });
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: [
                            ability.effects.setAsStud(),
                            ability.effects.setMaxBullets(4)
                        ]
                    }));
                    this.game.addMessage('{0} uses {1} and pays {2} GR to make {3} a stud', context.player, this, amountToPay, chosenTarget);
                }
                else {
                    this.game.addMessage('{0} uses {1} but does not have {2} GR to pay for {3}\'s bullet rating', context.player, this, amountToPay, chosenTarget);
                }
            }
        });
    }
}
export = Taiyari;
