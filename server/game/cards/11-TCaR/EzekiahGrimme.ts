import { requireDude, requireCard } from '../../types/cardScripts.js';
import type DrawCard = require('../../drawcard.js');
import type { CardScriptEvent } from '../../types/gameEvents.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import LegendCard = require('../../legendcard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class EzekiahGrimme extends LegendCard {
    static code = '19002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'current',
            condition: () => true,
            effect: [
                ability.effects.increaseCost({
                    playingTypes: ['shoppin', 'ability'],
                    amount: card => this.getNumOfCopiesInPlay(card),
                    match: card => card.getType() === 'spell' && card.controller.equals(this.controller)
                })
            ]
        });
        this.reaction<CardScriptEvent<'onPullSuccess'>>({
            title: 'React: Attach pulled spell',
            when: {
                onPullSuccess: event => event.source && event.source.isSpell() &&
                    event.pullingDude?.controller === this.controller &&
                    event.source.parent === event.pullingDude &&
                    event.pulledCard.isSpell()
            },
            cost: [ability.costs.bootSelf()],
            handler: context => {
                if(context.event.context?.pull) {
                    // set the flag to prevent discarding of pulled card in abilityresolver
                    context.event.context.pull.doNotHandlePulledCard = true;
                }
                this.game.promptForYesNo(context.player, {
                    title: 'Do you want to attach pulled Spell?',
                    onYes: player => {
                        this.game.addMessage('{0} uses {1} to attach pulled card {2} booted to {3}', player, this, context.event.pulledCard, context.event.pullingDude);
                        this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                            playType: 'ability',
                            abilitySourceType: 'card',
                            targetParent: requireDude(context.event.pullingDude),
                            booted: true
                        }), player, context.event.pulledCard);
                    },
                    onNo: player => {
                        player.handlePulledCard(context.event.pulledCard);
                    },
                    source: this
                });
            }
        });
        this.action({
            title: 'Noon: Reveal top 5 cards',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot(card => isDudeCard(card) &&
                    card.isSkilled())
            ],
            handler: context => {
                this.game.resolveGameAction(GameActions.revealTopCards({
                    context,
                    player: context.player,
                    amount: 5,
                    properties: {
                        activePromptTitle: 'Select a spell to attach',
                        selectCondition: revealedCard => {
                            if(!revealedCard.isSpell()) {
                                return false;
                            }
                            const copies = this.getNumOfCopiesInPlay(revealedCard);
                            if(copies < 2) {
                                return Boolean(revealedCard.canAttach(context.player, requireDude(context.costs.boot)));
                            }
                            return false;
                        },
                        onSelect: (player, spells) => {
                            if(!Array.isArray(spells)) {
                                throw new TypeError('This selection requires a card collection');
                            }
                            const selectedSpells = spells.map(requireCard);
                            this.game.addMessage('{0} uses {1} to attach {2} from revealed cards to {3} paying all costs', context.player, this, selectedSpells[0], context.costs.boot);
                            this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                                playType: 'ability',
                                abilitySourceType: 'card',
                                targetParent: requireDude(context.costs.boot)
                            }), player, selectedSpells[0]);
                        }
                    }
                }), context).thenExecute(() => {
                    context.player.shuffleDrawDeck();
                });
            }
        });
    }
    getNumOfCopiesInPlay(spell: DrawCard) {
        return this.game.filterCardsInPlay(card => card.title === spell.title && card.controller.equals(this.controller)).length;
    }
}
export = EzekiahGrimme;
