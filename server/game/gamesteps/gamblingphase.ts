import type {PhaseCard, PhasePlayer, PhaseGame, LowballResult} from '../types/phases.js';
import Phase = require('./phase.js');
import SimpleStep = require('./simplestep.js');
import CheatingResolutionPrompt = require('./gambling/cheatingresolutionprompt.js');
import DrawHandPrompt = require('./shootout/drawhandprompt.js');
import PhaseNames = require('../Constants/PhaseNames.js');

class GamblingPhase<Card extends PhaseCard = PhaseCard, Player extends PhasePlayer<Card> = PhasePlayer<Card>,
    Game extends PhaseGame<Card, Player> = PhaseGame<Card, Player>> extends Phase<Card, Player, Game> {
    lowballPot: number;
    constructor(game: Game) {
        super(game, PhaseNames.Gambling);

        this.lowballPot = 0;

        this.initialise([
            new SimpleStep<Game, Player, Card>(game, () => this.ante()),
            new SimpleStep<Game, Player, Card>(game, () => this.game.drawHands(5, null, 'lowball')),
            new DrawHandPrompt<Card, Player, Game>(game),
            new SimpleStep<Game, Player, Card>(game, () => this.game.revealHands()),
            new SimpleStep<Game, Player, Card>(game, () => this.cheatinResolutions()),
            new SimpleStep<Game, Player, Card>(game, () => this.determineWinner()),
            new SimpleStep<Game, Player, Card>(game, () => this.game.discardDrawHands()),
            new SimpleStep<Game, Player, Card>(game, () => this.resetModifiers())
        ]);
    }

    ante() {
        this.game.getPlayers().forEach(player => {
            if(player.getSpendableGhostRock() <= 0) {
                player.debtor = true;
                this.game.addMessage('{0} borrows 1 GR from bank and antes for lowball', player);
            } else {
                player.modifyGhostRock(-1);
                this.game.addMessage('{0} antes 1 GR for lowball', player);
            }
            this.lowballPot++;
        });
        this.game.raiseEvent('onPlayersAntedForLowball', { gamblingPhase: this });
    }

    cheatinResolutions() {
        this.game.queueStep(new CheatingResolutionPrompt<Card, Player, Game>(this.game));
    }

    findWinner(): Player | LowballResult<Player> {
        let onTiebreaker = false;
        const players = this.game.getPlayers();
        if(players.length === 1) {
            return players[0];
        }
        const rank0 = players[0].getTotalRank();
        const rank1 = players[1].getTotalRank();
        let winner: Player | undefined = players[0];

        if(rank1 < rank0) {
            winner = players[1];
        } else if(rank0 === rank1) {
            const tiebreakResult = this.game.resolveTiebreaker(players[0], players[1], true);

            onTiebreaker = true;
            winner = tiebreakResult.decision === 'exact tie' ? undefined : tiebreakResult.winner;
        }

        return { player: winner, onTiebreaker: onTiebreaker };
    }

    determineWinner() {
        // The legacy single-player path returns the player itself, then attaches
        // result fields to that same object. Keep that identity and mutation.
        let winner = this.findWinner() as Partial<LowballResult<Player>>;

        if(!winner) {
            this.game.addAlert('info', 'There is no winner of the lowball, players have to draw new hands.');
            this.game.discardDrawHands();
            this.game.drawHands();
            this.game.revealHands();
            // TODO M2 add window for cheatin resolutions
            winner = this.findWinner() as Partial<LowballResult<Player>>;
        }

        // TODO M2 need to resolve situation when there is exact tie and no winner
        // for now it will just put some player as first player
        if(!winner.player) {
            winner.player = this.game.getPlayers()[0];
            this.game.addAlert('danger', 'The result was exact tie. Setting {0} as winner', winner.player);
        }
        let debtorText = '';
        if(winner.player.debtor) {
            this.lowballPot--;
            winner.player.debtor = false;
            debtorText = '(-1 borrowed GR)';
        }
        if(winner.onTiebreaker) {
            this.game.addAlert('info', '{0} wins on tie breaker and receives {1} GR{2}', winner.player, this.lowballPot, debtorText);
        } else {
            this.game.addAlert('info', '{0} is the winner and receives {1} GR{2}', winner.player, this.lowballPot, debtorText);
        }

        this.game.setFirstPlayer(winner.player);
        this.game.raiseEvent('onLowballWinnerDetermined', { winner: winner.player });
        winner.player.modifyGhostRock(this.lowballPot);
    }

    resetModifiers() {
        this.game.getPlayers().forEach(player => {
            player.rankModifier = player.persistentRankModifier;
        });
    }
}

export = GamblingPhase;
