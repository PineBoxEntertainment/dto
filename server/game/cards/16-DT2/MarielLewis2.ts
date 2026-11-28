import { requireShootout, findOpponent, requireDude, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard');
import GameActions = require('../../GameActions');
class MarielLewis2 extends DudeCard {
    static code = '24057';
    setupCardAbilities() {
        this.action({
            title: 'Mariel Lewis',
            playType: ['shootout'],
            ifCondition: () => (!requireShootout(this.game).isJob() || !requireShootout(this.game).belongsToLeaderPlayer(this)) &&
                this.getPosseInfluence(this.controller) > this.getPosseInfluence(findOpponent(this.controller)),
            ifFailMessage: context => {
                if (requireShootout(this.game).isJob() && requireShootout(this.game).belongsToLeaderPlayer(this)) {
                    this.game.addMessage('{0} uses {1} but does not send anyone home because they are running a job', context.player, this);
                }
                else {
                    this.game.addMessage('{0} uses {1} but does not send anyone home because their posse\'s total influence is not more than the opposing posse\'s', context.player, this);
                }
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Choose a dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller !== this.controller &&
                        card.isParticipating()),
                    cardType: 'dude',
                    gameAction: card => {
                        const actions = ['removeFromPosse'];
                        if (requireDude(card).gamelocation !== this.gamelocation) {
                            actions.push('moveDude');
                        }
                        return actions;
                    },
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.sendHome({ card: selectedCard, options: { needToBoot: false } }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to send {2} home without booting', player, this, selectedCard);
                        });
                        return true;
                    }
                });
            }
        });
    }
    getPosseInfluence(player: Player | undefined) {
        let playerPosseDudes = requireShootout(this.game).getPosseByPlayer(player)?.getDudes() ?? [];
        return playerPosseDudes.reduce((memo, dude) => memo + Number(dude.influence), 0);
    }
}
export = MarielLewis2;
