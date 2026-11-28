import DrawCard = require('../../drawcard.js');
import { requireShootout, requireDude, requireAbility, requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import LegendCard = require('../../legendcard.js');
class DariusHellstromme extends LegendCard {
    static code = '19001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            when: {
                onShooterPicked: event => event.card.controller.equals(this.controller) &&
                    requireShootout(this.game).leaderPlayer?.equals(this.controller) &&
                    !event.card.hasAttachmentWithKeywords(['gadget', 'weapon'])
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(context.event.card),
                    effect: ability.effects.modifyBullets(-2)
                }));
            }
        });
        this.reaction({
            triggerBefore: true,
            title: 'Darius Hellstromme',
            when: {
                onCardAced: event => this.game.shootout &&
                    event.card.controller !== this.controller &&
                    isDudeCard(event.card) &&
                    event.card.isParticipating(),
                onCardDiscarded: event => this.game.shootout &&
                    event.card.controller !== this.controller &&
                    isDudeCard(event.card) &&
                    event.card.isParticipating()
            },
            cost: [ability.costs.bootSelf()],
            target: {
                activePromptTitle: 'Choose a gadget weapon',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card instanceof DrawCard && card.hasAllOfKeywords(['gadget', 'weapon']) &&
                        card.parent?.isParticipating()
                },
                cardType: ['goods'],
                gameAction: 'boot'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    this.game.promptForSelect(context.player, {
                        activePromptTitle: 'Select a dude with gadget weapon',
                        waitingPromptTitle: 'Waiting for opponent to select dude',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                            card.hasAttachmentWithKeywords(['gadget', 'weapon'])),
                        cardType: 'dude',
                        onSelect: (player, dude) => {
                            const selectedDude = requireDude(dude);
                            selectedDude.modifyControl(1);
                            this.game.addMessage('{0} uses {1} and boots {2} to give {3} permanent CP', player, this, chosenTarget, selectedDude);
                            return true;
                        },
                        source: this
                    });
                });
                if (context.event.name === 'onCardDiscarded') {
                    context.replaceHandler(event => {
                        this.game.resolveGameAction(GameActions.aceCard({ card: requireCard(event.card) }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to ace {2} instead of discarding', context.player, this, event.card);
                        });
                    });
                }
            }
        });
    }
}
export = DariusHellstromme;
