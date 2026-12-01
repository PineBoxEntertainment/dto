import { requireContext, requireOpponent } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');

class NegentropicPylon extends GoodsCard {
    static code = '26042';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.location === 'play area' && this.gamelocation === requireContext(requireOpponent(this.controller).outfit).uuid,
            match: this,
            effect: ability.effects.modifyControl(1)
        });
        this.traitReaction({
            when: { onPhaseStarted: event => this.location === 'play area' && event.phase === PhaseNames.Sundown },
            handler: context => {
                context.player.pull((_p, _v, suit) => {
                    if(suit === 'Clubs') {
                        context.player.discardCard(this);
                        this.game.addMessage('{0} pulled a club for {1}, discarding it.', context.player, this);
                    }
                });
            }
        });
    }
}

export = NegentropicPylon;
