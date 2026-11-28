import PlayWindow = require('../../server/game/gamesteps/playwindow.js');
import AttachmentPrompt = require('../../server/game/gamesteps/attachmentprompt.js');
import JokerPrompt = require('../../server/game/gamesteps/jokerprompt.js');
import TradingPrompt = require('../../server/game/gamesteps/highnoon/tradingprompt.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type Game = require('../../server/game/game.js');
import type Player = require('../../server/game/player.js');
export function playPrompts(game: Game, player: Player, card: DrawCard) {
    const window = new PlayWindow<DrawCard, Player, Game>(game, 'high noon', 'Act');
    window.makePlayOutOfOrder(player, card, {buttons: [{text: 'Pass', method: 'onPassOutOfOrder'}]});
    new AttachmentPrompt(game, player, card, {playingType: 'ability'}, (attachment, target) => attachment.uuid === target.uuid);
    new JokerPrompt(game, card, (pulled, value, suit) => pulled.uuid + value + suit, 2);
    new TradingPrompt(game, player, [card]);
    // @ts-expect-error Out-of-order buttons cannot invoke arbitrary methods.
    window.makePlayOutOfOrder(player, card, {buttons: [{method: 'missing'}]});
    // @ts-expect-error Attachment completion retains physical targets.
    new AttachmentPrompt(game, player, card, {}, (_attachment, target) => target.missing);
    // @ts-expect-error Joker bonuses are numeric.
    new JokerPrompt(game, card, () => true, 'two');
}
