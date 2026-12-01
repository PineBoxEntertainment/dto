import { requireOpponent } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import { requireContext, requireShootout } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard');
import GameActions = require('../../GameActions');
class MarielLewis extends DudeCard {
    static code = '12004';
    setupCardAbilities() {
        this.action({
            title: 'Mariel Lewis',
            playType: ['shootout'],
            ifCondition: () => this.getPosseInfluence(this.controller) > this.getPosseInfluence(requireOpponent(this.controller)),
            ifFailMessage: context => {
                this.game.addMessage('{0} uses {1} but does not send anyone home because their posse\'s total influence is not more than the opposing posse\'s', context.player, this);
            },
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                ifAble: true,
                gameAction: 'sendHome'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget, options: { needToBoot: false } }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to send {2} home without booting', context.player, this, chosenTarget);
                });
            }
        });
    }
    getPosseInfluence(player: Player) {
        const playerPosseDudes = requireContext(requireShootout(this.game).getPosseByPlayer(player)).getDudes();
        return playerPosseDudes.reduce((memo, dude) => memo + Number(dude.influence), 0);
    }
}
export = MarielLewis;
