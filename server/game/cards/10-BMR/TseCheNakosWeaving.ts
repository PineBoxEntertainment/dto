import DrawCard = require('../../drawcard.js');
import {requireBoardCard} from '../../types/cardScripts.js';
import {requireDude} from '../../types/cardScripts.js';
import {requireAbility} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');

class TseCheNakosWeaving extends SpellCard {
    static code = '18032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => this.locationCard && this.locationCard.getType() === 'deed',
            effect: [
                ability.effects.addKeyword('holy ground'),
                ability.effects.doesNotUnbootAtNightfall()
            ]
        });

        this.spellAction({
            title: 'Noon: Tse-Che-Nako\'s Weaving',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            difficulty: 7,
            onSuccess: (context) => {
const resolvedAbility = requireAbility(context);

                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Choose dude to move',
                    cardCondition: { 
                        location: 'play area', 
                        controller: 'current'
                    },
                    cardType: ['dude'],
                    gameAction: 'moveDude',
                    onSelect: (player, dude) => {
const selectedDude = requireDude(dude);

                        this.game.promptForLocation(player, {
                            activePromptTitle: 'Select destination',
                            cardCondition: { 
                                condition: card => card.isAdjacent(requireDude(context.caster).gamelocation) &&
                                    card.gamelocation !== selectedDude.gamelocation
                            },
                            onSelect: (player, location) => {
                                this.game.resolveGameAction(GameActions.moveDude({ 
                                    card: selectedDude, 
                                    targetUuid: requireBoardCard(location).uuid
                                }), context).thenExecute(() => {
                                    this.game.addMessage('{0} uses {1} to move {2} to {3}', player, this, context.target, location);
                                });
                                return true;
                            },
                            source: this,
                        });
                        const totemLocationCard = this.locationCard;
                        if(totemLocationCard instanceof DrawCard && totemLocationCard.booted) {
                            this.game.promptForYesNo(player, {
                                title: `Do you want to unboot ${totemLocationCard.title} ?`,
                                onYes: player => {
                                    this.game.resolveGameAction(GameActions.unbootCard({ card: totemLocationCard }), context).thenExecute(() => {
                                        this.lastingEffect(resolvedAbility, ability => ({
                                            until: {
                                                onRoundEnded: () => true,
                                                onDudeMoved: event => event.card === context.caster
                                            },
                                            match: requireDude(context.caster),
                                            effect: ability.effects.modifyControl(1)
                                        }));
                                        this.game.addMessage('{0} uses {1} to unboot {2} and to give {3} +1 CP until they move (or until end of turn)', 
                                            player, this, totemLocationCard, context.caster);                                 
                                    });
                                },
                                source: this
                            });
                        }
                        return true;
                    },
                    source: this,
                    context
                });
            },
            });
    }
}


export = TseCheNakosWeaving;
