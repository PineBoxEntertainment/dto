import CardNamePrompt = require('../../server/game/gamesteps/CardNamePrompt.js');
import ValuePrompt = require('../../server/game/gamesteps/valueprompt.js');
import DeckSearchPrompt = require('../../server/game/gamesteps/DeckSearchPrompt.js');
import SelectLocationPrompt = require('../../server/game/gamesteps/selectlocationprompt.js');
import RematchPrompt = require('../../server/game/gamesteps/RematchPrompt.js');
import CardSelector = require('../../server/game/CardSelector.js');
import type {SelectableCard} from '../../server/game/types/selectors.js';
import type {CardSelectionPlayer, CardSelectionGame} from '../../server/game/types/prompts.js';
import type {NamedCardData, CardNameGame, DeckSearchingPlayer, DeckSearchingGame, RematchGame, DeckSearchContext} from '../../server/game/types/specializedPrompts.js';

interface Card extends SelectableCard {code: string}
type Player = CardSelectionPlayer<Card> & DeckSearchingPlayer<Card> & {getOpponent(): Player};
type Game = CardSelectionGame<Card, Player> & DeckSearchingGame<Card, Player> & RematchGame<Player> & CardNameGame<Player, NamedCardData> & {townsquare: {locationCard: Card}};
declare const game: Game;
declare const player: Player;
new CardNamePrompt(game, {player, match: data => data.code === '10001', onSelect: (_player, name) => name.toUpperCase()});
const context = {choose: (_player: Player, value: number) => value.toFixed()};
new ValuePrompt(game, player, 'Value', 'choose', context, undefined);
// @ts-expect-error The named callback must exist on its context.
new ValuePrompt(game, player, 'Value', 'missing', context, undefined);
new DeckSearchPrompt<Card, Player, Game>(game, player, {
    cardCondition: (card, context) => card.code.length > context.selectedCards.length,
    onSelect: (_player, cards) => Array.isArray(cards) ? cards.map(card => card.code) : cards?.code
});
new SelectLocationPrompt<Card, Player, undefined, Game>(game, player, {cardCondition: () => true});
new RematchPrompt(game, player);
const selector = CardSelector.for<Card, DeckSearchContext<Card>>({});
declare const card: Card;
selector.canTarget(card, {selectedCards: []});
// @ts-expect-error Enumerating all targets still requires a full game context.
selector.hasEnoughTargets({selectedCards: []});
