import {requireOpponent, requireCard} from '../../types/cardScripts.js';
import type {CardScriptEvent} from '../../types/gameEvents.js';
import {requireDude} from '../../types/cardScripts.js';
import {requireAbility} from '../../types/cardScripts.js';
import {isDudeCard} from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames');
import GameActions = require('../../GameActions');
import OutfitCard = require('../../outfitcard.js');

class JusticeInExile extends OutfitCard {
    static code = '18004';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            when: {
                onDrawHandsRevealed: () => this.controller.getOpponent().isCheatin()
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);

                const opponent = requireOpponent(context.player);
                const choosingPlayer = context.player.isCheatin() ? opponent : context.player;
                resolvedAbility.selectAnotherTarget(choosingPlayer, context, {
                    activePromptTitle: 'Choose a card to raise bounty',
                    cardCondition: {
                        location: 'play area',
                        condition: card => isDudeCard(card) && (card.controller === opponent)
                    },
                    cardType: 'dude',
                    gameAction: 'addBounty',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);

                        this.game.resolveGameAction(GameActions.addBounty({ card: selectedCard }), context);
                        this.game.addMessage('{0} raises bounty on {1} due to {2}', player, selectedCard, this);
                        return true;
                    },
                    source: this,
                    context
                });
            }
        });

        this.reaction({
            title: 'React: Justice In Exile',
            triggerBefore: true,
            when: {
                onCardDiscarded: event => this.jieReactCondition(event),
                onCardLeftPlay: event => event.targetLocation !== 'discard pile' &&
                    this.jieReactCondition(event)
            },
            cost: ability.costs.bootSelf(),
            handler: context => {
                context.player.modifyGhostRock(2);
                if(context.event.name === 'onCardDiscarded') {
                    this.game.promptForYesNo(context.player, {
                        title: `Do you want to ace ${context.event.card.title} instead?`,
                        onYes: player => {
                            context.replaceHandler(event => {
                                this.game.resolveGameAction(GameActions.aceCard({ card: requireCard(event.card) }), context).thenExecute(() => {
                                    this.game.addMessage('{0} uses {1} to gain 2 GR and ace {2} instead of discarding',
                                        player, this, event.card);
                                });
                            });
                        },
                        source: this
                    });
                } else {
                    this.game.addMessage('{0} uses {1} to gain 2 GR', context.player, this);
                }
            }
        });
    }

    jieReactCondition(event: CardScriptEvent<'onCardDiscarded' | 'onCardLeftPlay'>) {
        return [PhaseNames.HighNoon, PhaseNames.Shootout].some(phase => phase === this.game.currentPhase) &&
            event.card.controller !== this.owner &&
            isDudeCard(event.card) &&
            event.card.isWanted() &&
            (event.originalGameLocation ? this.game.getDudesAtLocation(event.originalGameLocation, dude =>
                dude.controller === this.owner && dude.hasKeyword('deputy')).length : 0);
    }
}

export = JusticeInExile;
