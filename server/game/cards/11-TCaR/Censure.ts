import { requireContext, requireOpponent, requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class Censure extends SpellCard {
    static code = '19035';
    private abilityContext?: ScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Censure',
            playType: ['cheatin resolution'],
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                this.abilityContext = context;
                context.game.promptForYesNo(this.controller, {
                    title: 'Increase hand rank?',
                    onYes: () => {
                        this.game.promptWithMenu(context.player, this, {
                            activePrompt: {
                                menuTitle: 'Which player?',
                                buttons: [
                                    {
                                        text: context.player.name,
                                        method: 'chooseMe'
                                    },
                                    {
                                        text: context.player.getOpponent().name,
                                        method: 'chooseOpponent'
                                    }
                                ]
                            },
                            source: this
                        });
                    },
                    source: this
                });
                /* Check if this is a shootout and if so, reduce casualties */
                if (this.game.shootout) {
                    this.game.resolveGameAction(GameActions.decreaseCasualties({
                        player: context.player,
                        amount: 3
                    }), context);
                    context.game.promptForYesNo(this.controller, {
                        title: 'Send dude home booted?',
                        onYes: () => {
                            resolvedAbility.selectAnotherTarget(this.controller, context, {
                                activePromptTitle: 'Select dude to send home booted',
                                waitingPromptTitle: 'Waiting for opponent to select dude',
                                cardCondition: card => isDudeCard(card) && (card.location === 'play area' && card.isOpposing(this.controller)),
                                cardType: 'dude',
                                gameAction: ['sendHome', 'boot'],
                                onSelect: (player, card) => {
                                    const selectedCard = requireDude(card);
                                    this.game.addMessage('{0} uses {1} to reduce their casualties by 3 this round and to send {2} home booted', player, this, selectedCard);
                                    requireShootout(this.game).sendHome(selectedCard, context);
                                    return true;
                                }
                            });
                            return true;
                        },
                        onNo: () => {
                            this.game.addMessage('{0} uses {1} to reduce their casualties by 3 this round', context.player, this);
                        },
                        source: this
                    });
                }
            },
        });
    }
    chooseMe(player: Player) {
        if (player.modifyRank(2, this.abilityContext)) {
            this.game.addMessage('{0} uses {1} to raise their hand rank by 2', player, this);
        }
        return true;
    }
    chooseOpponent(player: Player) {
        if (requireOpponent(player).modifyRank(2, requireContext(this.abilityContext))) {
            this.game.addMessage('{0} uses {1} to raise {2}\'s hand rank by 2', player, this, player.getOpponent());
        }
        return true;
    }
}
export = Censure;
