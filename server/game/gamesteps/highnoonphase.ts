import type {PhaseCard, PhasePlayer, PhaseGame} from '../types/phases.js';
import PhaseNames = require('../Constants/PhaseNames.js');
import Phase = require('./phase.js');
import PlayWindow = require('./playwindow.js');
import SimpleStep = require('./simplestep.js');

class HighNoonPhase<Card extends PhaseCard = PhaseCard, Player extends PhasePlayer<Card> = PhasePlayer<Card>,
    Game extends PhaseGame<Card, Player> = PhaseGame<Card, Player>> extends Phase<Card, Player, Game> {
    prompt: PlayWindow<Card, Player, Game>;
    constructor(game: Game) {
        super(game, PhaseNames.HighNoon);
        this.prompt = new PlayWindow<Card, Player, Game>(game, PhaseNames.HighNoon, 'Actin\', Callin\' Out, Movin\', Shoppin\', or Tradin\'');
        this.initialise([
            new SimpleStep<Game, Player, Card>(game, () => this.game.checkWinCondition()),
            this.prompt
        ]);
    }

    passToNextPlayer() {
        this.prompt.nextPlayer();
    }
}

export = HighNoonPhase;
