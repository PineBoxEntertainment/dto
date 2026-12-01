import { requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class VasilisTheBoar extends DudeCard {
    static code = '13006';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isParticipating(),
            match: card => isDudeCard(card) && card.isOpposing(this.controller) && card.isWanted(),
            effect: [
                ability.effects.modifyValue(-2)
            ]
        });
        this.action({
            title: 'Vasilis the Boar',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose Vasilis\' weapon to use',
                cardCondition: { location: 'play area' },
                cardType: ['goods']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1}`s {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                chosenTarget.useAbility(context.player, {
                    doNotMarkActionAsTaken: true,
                    allowUsed: true,
                    skipCost: cost => cost.action?.name === 'boot',
                    callback: () => context.player.aceCard(chosenTarget, {}, context)
                });
            }
        });
    }
}
export = VasilisTheBoar;
