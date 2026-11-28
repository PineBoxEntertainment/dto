import { requireEffectLocation, requireCards, requireOpponent, requireDude, requireCard, requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import type {EngineCardTarget} from '../../types/core.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class DrJTGoodenough extends DudeCard {
    static code = '23017';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Dr. JT Goodenough',
            grifter: true,
            cost: ability.costs.bootSelf(),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.search<typeof context>({
                    title: 'Select 2 different Weapons',
                    match: {
                        allKeywords: ['gadget', 'weapon'],
                        not: { keyword: 'unique' },
                        condition: (card, context) => this.isNotAlreadySelected(card, context)
                    },
                    location: ['draw deck'],
                    numToSelect: 2,
                    mode: 'exactly',
                    message: {
                        format: '{player} plays {source} to search their draw deck and let opponent choose between {searchTarget}'
                    },
                    cancelMessage: {
                        format: '{player} plays {source} to search their draw deck, but does not select any Non-Unique Gadget Weapon'
                    },
                    handler: selection => {
                        const selectedWeapons = requireCards(selection);
                        const revealFunc = (card: import('../../types/visibility.js').VisibilityCard) => selectedWeapons.some(weapon => weapon === card);
                        this.game.cardVisibility.addRule(revealFunc);
                        const choosingPlayer = this.game.getNumberOfPlayers() === 1 ? context.player : requireOpponent(context.player);
                        this.game.promptForSelect(choosingPlayer, {
                            activePromptTitle: 'Choose a card to discard',
                            cardCondition: card => selectedWeapons.some(weapon => weapon === card),
                            onSelect: (player, weaponToDiscard) => {
                                const selectedWeaponToDiscard = requireCard(weaponToDiscard);
                                const weaponToAttach = selectedWeapons.reduce((keep, weapon) => {
                                    return weapon !== selectedWeaponToDiscard ? weapon : keep;
                                });
                                this.game.resolveGameAction(GameActions.discardCard({ card: selectedWeaponToDiscard }), context).thenExecute(() => {
                                    this.game.addMessage('{0} chooses to discard {1} as a result of {2}\'s ability', player, selectedWeaponToDiscard, this);
                                });
                                this.game.promptForSelect(context.player, {
                                    activePromptTitle: 'Select a dude for Weapon',
                                    cardCondition: card => card.location === 'play area' &&
                                        card.controller === this.controller,
                                    cardType: 'dude',
                                    onSelect: (player, dude) => {
                                        this.lastingEffect(resolvedAbility, ability => ({
                                            until: {
                                                onDrJTGoodenoughFinished: () => true
                                            },
                                            match: weaponToAttach,
                                            targetLocation: requireEffectLocation(weaponToAttach.location),
                                            effect: ability.effects.doesNotHaveToBeInvented()
                                        }));
                                        this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                                            playType: 'ability',
                                            abilitySourceType: 'card',
                                            targetParent: requireDude(dude)
                                        }), player, weaponToAttach);
                                        return true;
                                    },
                                    source: this
                                });
                                return true;
                            },
                            source: this
                        });
                        context.player.discardFromHand(1, discarded => this.game.addMessage('{0} uses {1} to discard {2} from their hand', context.player, this, discarded), {
                            title: this.title
                        }, context);
                        this.game.queueSimpleStep(() => {
                            this.game.cardVisibility.removeRule(revealFunc);
                            context.player.shuffleDrawDeck();
                            this.game.raiseEvent('onDrJTGoodenoughFinished');
                        });
                    }
                }), context);
            }
        });
    }
    isNotAlreadySelected(card: DrawCard, context: {selectedCards?: EngineCardTarget[]}) {
        const selectedCards = context.selectedCards ?? [];
        if (selectedCards.length === 0) {
            return true;
        }
        return !selectedCards.some(selectedCard => selectedCard instanceof DrawCard && card.code === selectedCard.code);
    }
}
export = DrJTGoodenough;
