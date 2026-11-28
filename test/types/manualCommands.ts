import ChatCommands = require('../../server/game/chatcommands.js');
import DropCommand = require('../../server/game/ServerCommands/DropCommand.js');
import type Game = require('../../server/game/game.js');
import type Player = require('../../server/game/player.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type TownsquareCard = require('../../server/game/townsquarecard.js');

export function manualCommands(game: Game, player: Player, card: DrawCard, town: TownsquareCard) {
    new DropCommand(game, player, card, 'hand').execute();
    const chat = new ChatCommands(game);
    chat.executeCommand(player, '/draw', ['/draw', '2']);
    chat.commands['/draw'](player, []);
    // @ts-expect-error Manual drops require physical cards.
    new DropCommand(game, player, town, 'hand');
    // @ts-expect-error Command keys are finite.
    chat.commands['/unknown'] = () => true;
    // @ts-expect-error Command arguments are strings.
    chat.draw(player, ['/draw', 2]);
    return chat;
}
