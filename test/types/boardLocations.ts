import Locations = require('../../server/game/gamelocation.js');
import type {BoardController, BoardCard, BoardDude, BoardGame} from '../../server/game/types/board.js';

interface Player extends BoardController {score: number}
interface Card extends BoardCard {owner: Player; controllingPlayer: Player; production: number}
interface Dude extends BoardDude {controller: Player; bullets: number}
interface Game extends BoardGame<Dude> {round: number}
declare const game: Game;
declare const card: Card;
declare const dude: Dude;
const location = new Locations.GameLocation<Dude, Game, Card>(game, card, null, 1);
location.addDude(dude);
const production: number = location.locationCard.production;
const occupantBullets: number = location.getDudes()[0].bullets;
const controller = location.determineController();
const score: number | undefined = controller?.score;
const round: number = new Locations.TownSquare<Dude, Game>(game).locationCard.game.round;
void [production, occupantBullets, score, round];
// @ts-expect-error Street order is numeric.
new Locations.GameLocation(game, card, null, 'left');
// @ts-expect-error Occupant UUIDs are strings.
location.occupants.push(1);
