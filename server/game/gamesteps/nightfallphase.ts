import type {PhaseCard, PhasePlayer, PhaseGame} from '../types/phases.js';
import Phase = require('./phase.js');
import SimpleStep = require('./simplestep.js');
import DiscardPrompt = require('./nightfall/discardprompt.js');
import NightfallPrompt = require('./nightfall/nightfallprompt.js');
import DiscardToHandSizePrompt = require('./nightfall/discardtohandsizeprompt.js');
import PhaseNames = require('../Constants/PhaseNames.js');
class NightfallPhase<Card extends PhaseCard = PhaseCard, Player extends PhasePlayer<Card> = PhasePlayer<Card>,
    Game extends PhaseGame<Card, Player> = PhaseGame<Card, Player>> extends Phase<Card, Player, Game> {
    constructor(game: Game) {
        super(game, PhaseNames.Nightfall);
        this.initialise([
            new DiscardPrompt(game),
            new DiscardToHandSizePrompt(game),
            new SimpleStep<Game, Player, Card>(game, () => this.nightfallRedraw()),
            new SimpleStep<Game, Player, Card>(game, () => this.game.raiseEvent('onNightfallUnbooting')),
            new SimpleStep<Game, Player, Card>(game, () => this.unbootCards()),
            new SimpleStep<Game, Player, Card>(game, () => this.game.endRound()),
            new NightfallPrompt(game)
        ]);
    }

    nightfallRedraw() {
        this.game.getPlayers().forEach(player => {
            player.redrawToHandSize(PhaseNames.Nightfall);
            this.game.raiseEvent('onAfterHandRefill', { player });
        });
    }

    unbootCards() {
        this.game.getPlayers().forEach(player => {
            player.cardsInPlay.forEach(card => {
                if(!card.options.contains('doesNotUnbootAtNightfall')) {
                    player.unbootCard(card);
                }
            });
        });
    }
}

export = NightfallPhase;
