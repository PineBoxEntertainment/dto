import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import type { EventNode } from '../../types/events.js';
import { requireContext, requireDude, type ScriptContext } from '../../types/cardScripts.js';
import { requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class EagleWardens extends OutfitCard {
    static code = '09002';
    private abilityContext?: ScriptContext;
    private abilitySelectedCard?: DrawCard;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Eagle Wardens',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot(card => card.location === 'play area' &&
                    card.controller === this.owner &&
                    isDudeCard(card) &&
                    card.gamelocation === this.game.townsquare.uuid)
            ],
            handler: context => {
                this.abilityContext = context;
                const cardsToDraw = Number(requireDude(context.costs.boot).influence) < 2 ? 2 : 3;
                context.player.drawCardsToHand(cardsToDraw, context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} and boots {2} to draw {3} cards', context.player, this, context.costs.boot, cardsToDraw);
                    this.game.promptForSelect(context.player, {
                        activePromptTitle: 'Select a card',
                        cardCondition: { location: 'hand', controller: 'current' },
                        onSelect: (player, card) => {
                            const selectedCard = requireCard(card);
                            this.abilitySelectedCard = selectedCard;
                            this.game.promptWithMenu(player, this, {
                                activePrompt: {
                                    menuTitle: `Choose action on ${selectedCard.title}`,
                                    buttons: [
                                        { text: 'Ace card', method: 'eagleWardensAction', arg: 'ace' },
                                        { text: 'Discard card', method: 'eagleWardensAction', arg: 'discard' }
                                    ]
                                },
                                source: this
                            });
                            return true;
                        },
                        source: this,
                        context
                    });
                });
            }
        });
    }
    eagleWardensAction(player: Player, arg: string) {
        const action = arg === 'ace' ? GameActions.aceCard({ card: requireContext(this.abilitySelectedCard) }) :
            GameActions.discardCard({ card: requireContext(this.abilitySelectedCard) });
        this.game.resolveGameAction<ScriptContext, EventNode>(action, requireContext(this.abilityContext)).thenExecute(() => {
            this.game.addMessage('{0} uses {1} to {2} {3}', player, this, arg, this.abilitySelectedCard);
        });
        return true;
    }
}
export = EagleWardens;
