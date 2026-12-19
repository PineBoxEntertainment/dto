import type {PhaseCard, PhasePlayer, PhaseGame} from '../types/phases.js';
import PhaseNames = require('../Constants/PhaseNames.js');
import Phase = require('./phase.js');
import SimpleStep = require('./simplestep.js');

class ProductionPhase<Card extends PhaseCard = PhaseCard, Player extends PhasePlayer<Card> = PhasePlayer<Card>,
    Game extends PhaseGame<Card, Player> = PhaseGame<Card, Player>> extends Phase<Card, Player, Game> {
    constructor(game: Game) {
        super(game, PhaseNames.Production);
        this.initialise([
            new SimpleStep<Game, Player, Card>(game, () => this.receiveProduction()),
            new SimpleStep<Game, Player, Card>(game, () => game.raiseEvent('onProductionReceived'))
        ]);
    }

    receiveProduction() {
        this.game.getPlayers().forEach(player => {
            let production = player.receiveProduction();
            let debtorText = '';
            if(player.debtor) {
                production--;
                player.debtor = false;
                debtorText = '(-1 borrowed GR)';
            }
            player.ghostrock += production;
            this.game.addMessage('{0} has received production of {1} GR{2}', player, production, debtorText);
        });
    }
}

export = ProductionPhase;
