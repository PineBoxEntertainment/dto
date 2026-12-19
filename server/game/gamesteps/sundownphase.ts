import type {PhaseCard, PhasePlayer, PhaseGame} from '../types/phases.js';
import Phase = require('./phase.js');
import SimpleStep = require('./simplestep.js');
import PhaseNames = require('../Constants/PhaseNames.js');
class SundownPhase<Card extends PhaseCard = PhaseCard, Player extends PhasePlayer<Card> = PhasePlayer<Card>,
    Game extends PhaseGame<Card, Player> = PhaseGame<Card, Player>> extends Phase<Card, Player, Game> {
    constructor(game: Game) {
        super(game, PhaseNames.Sundown);
        this.initialise([
            new SimpleStep<Game, Player, Card>(game, () => this.game.raiseEvent('onAtStartOfSundown')),
            new SimpleStep<Game, Player, Card>(game, () => this.checkWinCondition()),
            new SimpleStep<Game, Player, Card>(game, () => this.reportCurrentStats())
        ]);
    }

    checkWinCondition() {
        const potentialWinner: Player[] = [];
        this.game.getPlayers().forEach(player => {
            const opponents = this.game.getPlayers().filter(activePlayer => activePlayer !== player);
            if(opponents.length > 0 && opponents.every(opponent => opponent.getTotalInfluence() < player.getTotalControl())) {
                potentialWinner.push(player);
            }
        });

        if(potentialWinner.length === 1) {
            this.game.recordWinner(potentialWinner[0], 'Control points greater than influence');
        } else if(potentialWinner.length === 2) {
            if(potentialWinner[0].getTotalControl() > potentialWinner[1].getTotalControl()) {
                this.game.recordWinner(potentialWinner[0], 'Control points greater than influence on tiebreaker');
            }
            if(potentialWinner[1].getTotalControl() > potentialWinner[0].getTotalControl()) {
                this.game.recordWinner(potentialWinner[1], 'Control points greater than influence on tiebreaker');
            }
        }
        this.game.raiseEvent('onSundownAfterVictoryCheck');
    }

    reportCurrentStats() {
        this.game.getPlayers().forEach(player => {
            this.game.addMessage('{0}: {1} CP | {2} influence', player, player.getTotalControl(), player.getTotalInfluence());
        });
    }
}

export = SundownPhase;
