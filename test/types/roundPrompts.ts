import StartingPossePrompt = require('../../server/game/gamesteps/setup/startingposseprompt.js');
import UpkeepPrompt = require('../../server/game/gamesteps/upkeep/upkeepprompt.js');
import DiscardToHandSizePrompt = require('../../server/game/gamesteps/nightfall/discardtohandsizeprompt.js');
import ReadyPrompt = require('../../server/game/gamesteps/readyprompt.js');
import type {RoundPromptCard, RoundPromptPlayer, RoundPromptGame} from '../../server/game/types/roundPrompts.js';
import {requireAutomaton, requireCardArray} from '../../server/game/types/roundPrompts.js';

interface Card extends RoundPromptCard {code: string; uuid: string}
interface Player extends RoundPromptPlayer<Card> {id: string; score: number}
interface Game extends RoundPromptGame<Card, Player> {round: number}

export function checkRoundPrompts(game: Game, player: Player, card: Card) {
    const setup = new StartingPossePrompt<Card, Player, Game>(game);
    const upkeep = new UpkeepPrompt<Card, Player, Game>(game);
    const discard = new DiscardToHandSizePrompt<Card, Player, Game>(game);
    const ready = new ReadyPrompt<Card, Player, Game>(game);
    setup.roundUpPosse(player);
    upkeep.onCardClicked(player, card);
    void upkeep.selectedCards[0].code;
    discard.discardCards(player, [card]);
    const flag: boolean | undefined = ready.completionCondition(player);
    const opponent = requireAutomaton<Card, Player>(game).getOpponent();
    const score: number | undefined = 'score' in opponent ? opponent.score : undefined;
    const round: number = discard.game.round;
    game.promptForSelect(player, {multiSelect: true, cardCondition: c => c.uuid === card.uuid,
        onSelect: (p, result) => {
            p.score += requireCardArray(result).length; return true;
        }});
    // @ts-expect-error Card and player identities remain distinct.
    upkeep.onCardClicked(card, player);
    // @ts-expect-error Discard callbacks take an array.
    discard.discardCards(player, card);
    // @ts-expect-error Prompt cards retain their supplied shape.
    upkeep.selectedCards.push(player);
    // @ts-expect-error Concrete game fields remain typed.
    void setup.game.missing;
    // @ts-expect-error Solo callbacks keep concrete card arrays.
    requireAutomaton<Card, Player>(game).getCardsToDiscardForUpkeep([player]);
    // @ts-expect-error Selected cards are a card, array or undefined at the prompt boundary.
    game.promptForSelect(player, {onSelect: (_p, result) => result.missing});
    void [flag, score, round];
}
