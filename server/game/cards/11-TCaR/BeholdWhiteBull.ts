import { requireOpponent, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import TechniqueCard = require('../../techniquecard.js');
class BeholdWhiteBull extends TechniqueCard {
    static code = '19041';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.techniqueAction({
            title: 'Shootout: Behold White Bull',
            playType: ['shootout'],
            cost: ability.costs.bootKfDude(),
            onSuccess: (context) => {
                this.game.getPlayers().forEach(player => this.game.resolveGameAction(GameActions.increaseCasualties({
                    player: player,
                    amount: Number(context.kfDude.influence)
                }), context));
                this.game.addMessage('{0} uses {1} to increase casualties for both posses by {2}', context.player, this, context.kfDude.influence);
                this.game.promptForYesNo(requireOpponent(context.player), {
                    title: 'Do you want to send your Dudes home booted?',
                    onYes: player => {
                        requireShootout(this.game).actOnPlayerPosse(player, card => {
                            requireShootout(this.game).sendHome(card, context);
                        });
                        context.kfDude.modifyControl(2);
                        this.game.resolveGameAction(GameActions.unbootCard({ card: context.kfDude }), context);
                        this.game.addMessage('{0} uses {1} to unboot {2} and give them 2 CP because {3} decided to send their dudes home booted', context.player, this, context.kfDude, context.player.getOpponent());
                    },
                    source: this
                });
            },
        });
    }
}
export = BeholdWhiteBull;
