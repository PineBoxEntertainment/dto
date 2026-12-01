import DudeCard = require('../../dudecard.js');
import { requireAbility, requireCard, requireOpponent } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');

class SteelSwarm extends GoodsCard {
    static code = '26039';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Steel Swarm',
            playType: 'cheatin resolution',
            cost: ability.costs.bootSelf(),
            target: {
                choosingPlayer: 'opponent',
                activePromptTitle: 'Select a dude to boot.',
                waitingPromptTitle: 'Waiting for opponent to select dude',
                cardCondition: {
                    location: 'play area',
                    condition: card => card.controller === requireOpponent(this.controller) && !this.game.shootout || card.isParticipating()
                },
                cardType: 'dude'
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.bootCard({ card: requireCard(context.target) }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to boot {2}.', context.player, this, context.target);
                });
                if(this.game.shootout) {
                    this.game.resolveGameAction(GameActions.decreaseCasualties({ player: this.controller, amount: 2 }), context)
                        .thenExecute(() => {
                            this.game.addMessage('{0} also reduces casualties by 2.', this);
                        }).thenExecute(() => {
                            requireAbility(context).selectAnotherTarget(this.controller, context, {
                                activePromptTitle: 'Select another dude to boot in the shootout.',
                                waitingPromptTitle: 'Waiting for opponent to select dude.',
                                cardCondition: card => card instanceof DudeCard && card.isParticipating() && card.controller !== context.player,
                                cardType: 'dude',
                                onSelect: (_, card) => {
                                    this.game.resolveGameAction(GameActions.bootCard({ card: requireCard(card) }), context).thenExecute(() => {
                                        this.game.addMessage('{0} also boots {1}.', this, card);
                                    });
                                    return true;
                                }
                            });
                        });
                }
            }
        });
    }
}

export = SteelSwarm;
