import type {PhaseCard, PhasePlayer, PhaseGame} from '../types/phases.js';
import PhaseNames = require('../Constants/PhaseNames.js');
import Phase = require('./phase.js');
import UpkeepPrompt = require('./upkeep/upkeepprompt.js');

class UpkeepPhase<Card extends PhaseCard = PhaseCard, Player extends PhasePlayer<Card> = PhasePlayer<Card>,
    Game extends PhaseGame<Card, Player> = PhaseGame<Card, Player>> extends Phase<Card, Player, Game> {
    constructor(game: Game) {
        super(game, PhaseNames.Upkeep);
        this.initialise([
            new UpkeepPrompt(game)
        ]);
    }
}

export = UpkeepPhase;
