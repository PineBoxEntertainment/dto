import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireCard, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class LydiaBearHands extends DudeCard {
    static code = '09020';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Lydia Bear-Hands',
            playType: ['resolution'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a spirit to boot',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card instanceof DrawCard && card.parent === this && card.isSpirit()
                },
                cardType: ['spell'],
                gameAction: 'boot'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    this.game.promptForSelect(context.player, {
                        activePromptTitle: 'Select a dude',
                        waitingPromptTitle: 'Waiting for opponent to select dude',
                        cardCondition: card => isDudeCard(card) && (card.controller === this.controller &&
                            card.isParticipating()),
                        cardType: 'dude',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.untilEndOfShootoutPhase(resolvedAbility, ability => ({
                                match: selectedCard,
                                effect: ability.effects.addKeyword('harrowed')
                            }));
                            this.game.addMessage('{0} uses {1} and boots {2} to give {3} the Harrowed keyword', player, this, chosenTarget, selectedCard);
                            return true;
                        },
                        source: this
                    });
                });
            }
        });
    }
}
export = LydiaBearHands;
