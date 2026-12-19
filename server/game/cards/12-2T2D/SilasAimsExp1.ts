import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class SilasAimsExp1 extends DudeCard {
    static code = '20028';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: this,
            effect: ability.effects.dynamicBullets(() => this.bounty > 4 ? 4 : this.bounty)
        });
        this.action({
            title: 'Silas Aims (Exp.1)',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            options: {
                skipCost: cost => cost.action?.name === 'boot' &&
                    this.game.shootout && this.game.shootout.mark === this
            },
            target: {
                activePromptTitle: 'Choose a dude to send home',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (Number(card.bullets) < this.bounty)
                },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context);
            }
        });
    }
}
export = SilasAimsExp1;
