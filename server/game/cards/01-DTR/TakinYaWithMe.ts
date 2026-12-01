import { requireShootout, requireOpponent } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
import TakeYerLumpsPrompt = require('../../gamesteps/shootout/takeyerlumpsprompt.js');
import type Player = require('../../player.js');
import type Shootout = require('../../gamesteps/shootout.js');
import type DrawCard = require('../../drawcard.js');
class TakinYaWithMe extends ActionCard {
    static code = '01140';
    setupCardAbilities() {
        this.reaction({
            title: 'React: Takin\' Ya With Me',
            when: {
                onTakenCasualties: event => event.shootout.loser === this.controller &&
                    event.player === this.controller && !!event.player &&
                    this.canBeTakenWithMe(event.player, event.shootout, event.casualtiesTaken)
            },
            handler: context => {
                const shootout = requireShootout(this.game);
                this.game.resolveGameAction(GameActions.increaseCasualties({
                    player: requireOpponent(context.player),
                    amount: 1
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to take some of {2}\'s dudes or sidekicks with them', context.player, this, context.player.getOpponent());
                    shootout.queueStep(new TakeYerLumpsPrompt(this.game, [context.player.getOpponent().name], this));
                });
            }
        });
    }
    canBeTakenWithMe(player: Player, shootout: Shootout, takenCasualties: DrawCard[]) {
        const opponentPosse = shootout.getPosseByPlayer(requireOpponent(player));
        if(!opponentPosse) {
            return false;
        }
        const opponentPosseDudes = opponentPosse.getDudes();
        const reducer = (highest: number, current: number) => current > highest ? current : highest;
        const highestBullets = takenCasualties.map(casualty => casualty.bullets || 0).reduce(reducer, 0);
        return opponentPosseDudes.some(dude => Number(dude.bullets) <= highestBullets);
    }
}
export = TakinYaWithMe;
