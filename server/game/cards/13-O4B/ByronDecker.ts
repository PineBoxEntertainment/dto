import { incomingPlayType, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class ByronDecker extends DudeCard {
    static code = '21035';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachmentWithKeywords(['weapon', 'gadget']),
            match: this,
            effect: ability.effects.modifyInfluence(1)
        });
        this.reaction({
            title: 'Byron Decker',
            triggerBefore: true,
            when: {
                onCardAced: event => event.canPrevent && event.card === this &&
                    (event.isCasualty || (event.context && ['shootout', 'resolution'].some(type => type === incomingPlayType(event.context))))
            },
            target: {
                activePromptTitle: 'Select dude to save Byron',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: true,
                    condition: card => isDudeCard(card) && (card !== this)
                },
                cardType: ['dude'],
                gameAction: 'discard'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                context.event.cancel();
                this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} and discards {2} to save {1}', context.player, this, chosenTarget);
                });
            }
        });
    }
}
export = ByronDecker;
