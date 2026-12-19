import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class Incubation extends ActionCard {
    static code = '06020';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => !!this.parent && isDudeCard(this.parent),
            effect: [
                ability.effects.modifyBullets(-1),
                ability.effects.modifyInfluence(-1),
                ability.effects.modifyValue(-3),
                ability.effects.addCardAction({
                    title: 'Recover from Incubation',
                    playType: ['noon'],
                    cost: ability.costs.bootSelf(),
                    message: context => this.game.addMessage('{0} boots {1} to discard an {2} attached to them', context.player, context.source, this),
                    handler: context => this.game.resolveGameAction(GameActions.discardCard({ card: this }), context)
                })
            ]
        });
        this.action({
            title: 'Noon: Incubation',
            playType: 'noon',
            condition: () => !this.parent,
            target: {
                activePromptTitle: 'Choose a booted dude at home to incubate',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    booted: true,
                    condition: card => isDudeCard(card) && (card.isAtHome())
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                context.player.attach(this, chosenTarget, 'ability', () => {
                    this.game.addMessage('{0} uses {1} on {2}', context.player, this, chosenTarget);
                });
            }
        });
    }
}
export = Incubation;
