import { requireAbility, requireCard, requireContext, requireOpponent } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class Pianogeist extends DudeCard {
    static code = '26005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isInOpponentsHome(),
            match: this,
            effect: ability.effects.modifyUpkeep(-1)
        });
        this.action({
            title: 'Pianogeist',
            playType: 'noon',
            condition: () => requireOpponent(this.controller).ghostrock > this.controller.ghostrock,
            message: context =>
                this.game.addMessage('{0} uses {1} to move to {2}.',
                    context.player, this, requireOpponent(context.player).outfit),
            handler: context => {
                this.game.resolveGameAction(
                    GameActions.moveDude({
                        card: this,
                        targetUuid: requireContext(requireOpponent(this.controller).outfit).uuid
                    }), context);
                requireAbility(context).selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude to boot.',
                    waitingPromptTitle: 'Waiting for opponent to select dude...',
                    cardCondition: card => card.gamelocation === this.gamelocation,
                    cardType: 'dude',
                    onSelect: (player, card) => {
                        this.game.resolveGameAction(GameActions.bootCard({ card: requireCard(card) }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to boot {2}.', player, this, card);
                        });
                        return true;
                    }
                });
            }
        });
    }
}

export = Pianogeist;
