import Phase = require('../../server/game/gamesteps/phase.js');
import Phases = require('../../server/game/gamesteps/Phases.js');
import GamblingPhase = require('../../server/game/gamesteps/gamblingphase.js');
import type {PhaseCard, PhasePlayer, PhaseGame} from '../../server/game/types/phases.js';

interface Card extends PhaseCard {uuid: string; bullets: number}
interface Player extends PhasePlayer<Card> {id: string; score: number}
interface Game extends PhaseGame<Card, Player> {round: number}

export function checkPhases(game: Game, player: Player, card: Card) {
    const phase = new Phase<Card, Player, Game>(game, 'setup');
    const created = Phases.createStep<Card, Player, Game>('gambling', game);
    const round: number = created.game.round;
    const lowball = new GamblingPhase<Card, Player, Game>(game);
    const result = lowball.findWinner();
    if('id' in result) {
        const score: number = result.score; void score;
    } else if(result.player) {
        const id: string = result.player.id; void id;
    }
    phase.initialise([{continue: () => false, onCardClicked: (p, c) => p.score > c.bullets,
        onMenuCommand: () => true, clearSelectedCards: p => {
            p.score = 0;
        }, isCorrectPrompt: () => true}]);
    phase.onCardClicked(player, card);
    game.raiseEvent('onSetupDrawDeckShuffled', {player});
    game.raiseEvent('onProductionReceived');
    // @ts-expect-error The phase keeps its concrete game.
    void created.game.missing;
    // @ts-expect-error Player and card identities differ.
    phase.onCardClicked(card, player);
    // @ts-expect-error Factory names are fixed.
    Phases.createStep<Card, Player, Game>('high noon', game);
    // @ts-expect-error Event payloads retain the player type.
    game.raiseEvent('onAfterHandRefill', {player: card});
    // @ts-expect-error Payload-free events do not accept arbitrary records.
    game.raiseEvent('onProductionReceived', {});
    // @ts-expect-error Unknown phases are rejected.
    new Phase<Card, Player, Game>(game, 'unknown');
    // @ts-expect-error Winner results may lack a player after an exact tie.
    const winner: Player = result.player;
    void [round, winner];
}
