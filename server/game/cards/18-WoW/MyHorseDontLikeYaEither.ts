import { requireCard, requireDude, requireOpponent } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');

class MyHorseDontLikeYaEither extends ActionCard {
    static code = '26054';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'My Horse Don\'t Like Ya Either',
            playType: 'noon',
            cost: ability.costs.boot({
                type: 'goods',
                location: 'play area',
                controller: 'current',
                condition: card => card.hasKeyword('horse') && this.isCardAtLocationWithOpposingDudes(card)
            }),
            handler: context => {
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select a dude to call out.',
                    waitingPromptTitle: 'Waiting for opponent to select a dude to call out.',
                    cardCondition: card => card.location === 'play area' && card.gamelocation === requireCard(context.costs.boot).gamelocation &&
                        card.controller === requireOpponent(context.player),
                    cardType: 'dude',
                    onSelect: (player, card) => {
                        this.game.addMessage('{0} uses {1}, booting {2}\'s {3} to call out {4}',
                            player, this, requireCard(context.costs.boot).parent, context.costs.boot, card);
                        this.game.resolveGameAction(GameActions.callOut({ caller: requireDude(requireCard(context.costs.boot).parent), callee: requireDude(card) }), context);
                        return true;
                    }
                });
            }
        });
    }

    isCardAtLocationWithOpposingDudes(card: {gamelocation: string}) {
        return this.game.getDudesAtLocation(card.gamelocation, dude => dude.controller === requireOpponent(this.controller)).length > 0;
    }
}

export = MyHorseDontLikeYaEither;
