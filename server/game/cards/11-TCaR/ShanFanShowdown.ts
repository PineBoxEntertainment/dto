import { incomingPlayType, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard');
import GameActions = require('../../GameActions');
class ShanFanShowdown extends ActionCard {
    static code = '19044';
    setupCardAbilities() {
        this.reaction({
            title: 'React: Shan Fan Showdown!',
            when: {
                onPossesFormed: () => true
            },
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.hasAttachmentWithKeywords(['melee', 'weapon']))
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to unboot {2} and set them as stud. Hand ranks and casualties cannot be modified this shootout', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.setAsStud()
                }));
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this.game.getPlayers(),
                    effect: [
                        ability.effects.cannotModifyHandRanks(this, context => ['shootout', 'resolution', 'react'].some(type => type === incomingPlayType(context))),
                        ability.effects.cannotIncreaseCasualties(this, context => ['shootout', 'resolution', 'react'].some(type => type === incomingPlayType(context))),
                        ability.effects.cannotDecreaseCasualties(this, context => ['shootout', 'resolution', 'react'].some(type => type === incomingPlayType(context)))
                    ]
                }));
            }
        });
    }
}
export = ShanFanShowdown;
