import Deck = require('../../server/game/Deck.js');
import type Player = require('../../server/game/player.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type OutfitCard = require('../../server/game/outfitcard.js');
import type LegendCard = require('../../server/game/legendcard.js');
import SpellCard = require('../../server/game/spellcard.js');
import Locations = require('../../server/game/gamelocation.js');
import type {BoardDude, BoardGame, BoardCard} from '../../server/game/types/board.js';

declare const player: Player;
declare const host: DrawCard;
const prepared = new Deck({drawCards: [{card: {type_code: 'goods', cost: 'X'}, count: 2}]}).prepare(player);
const outfit: OutfitCard = prepared.outfit;
const legend: LegendCard | undefined = prepared.legend;
const cards: DrawCard[] = prepared.allCards;
const spell = new SpellCard(player, {type_code: 'spell', keywords: 'Spirit • Totem'});
spell.canAttach(player, host, 'shoppin');
// @ts-expect-error Card counts are numeric.
new Deck({drawCards: [{card: {}, count: 'two'}]});
// @ts-expect-error A prepared deck can have no legend.
const required: LegendCard = prepared.legend;
// @ts-expect-error Playing type identifiers retain their finite domain.
spell.canAttach(player, host, 'shopping');
declare const location: Locations.GameLocation<BoardDude, BoardGame<BoardDude>, BoardCard>;
void [outfit, legend, cards, required, location];
