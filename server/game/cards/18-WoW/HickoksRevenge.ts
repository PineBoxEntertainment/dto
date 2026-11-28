import { requireAbility, requireContext, requireDude, requireOpponent, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');

class HickoksRevenge extends ActionCard {
    static code = '26052';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            targetController: 'current',
            condition: () => this.game.shootout && requireOpponent(this.controller).getHandRank()?.rank === 11,
            effect: ability.effects.reduceSelfCost('any', 2)
        });

        this.action({
            title: 'Hickok\'s Revenge',
            playType: 'resolution',
            handler: context => {
                const token = context.player.placeToken('Gunslinger', requireContext(requireShootout(this.game).shootoutLocation.uuid));
                this.game.resolveGameAction(GameActions.joinPosse({ card: requireDude(token), options: { moveToPosse: false } }), context);
                this.game.addMessage('{0} uses {1} to call a {2} into the shootout.', context.player, this, token);
                if(requireOpponent(this.controller).getHandRank()?.rank === 11) {
                    this.applyAbilityEffect(requireAbility(context), ability => ({
                        match: token,
                        effect: ability.effects.modifyBullets(2)
                    }));
                    this.game.resolveGameAction(GameActions.decreaseCasualties({
                        player: this.controller,
                        amount: 3
                    }), context);
                    this.game.addMessage('{0} also has 2 lower cost, reduces casualties by 3, and gives the {1} +2 bullets.',
                        this, token);
                }
            }
        });
    }
}

export = HickoksRevenge;
