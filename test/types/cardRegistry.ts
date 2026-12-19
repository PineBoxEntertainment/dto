import Cards = require('../../server/game/cards/index.js');
import loadCards = require('../../server/game/cards/loadCards.js');
import DrawCard = require('../../server/game/drawcard.js');
import Shotgun = require('../../server/game/cards/01-DTR/Shotgun.js');
import type Player = require('../../server/game/player.js');
import type {CardRegistry, RegisteredCardConstructor} from '../../server/game/types/cardRegistry.js';

export function cardRegistryContracts(player: Player, directory: string, code: string) {
    const registry: CardRegistry = loadCards(directory);
    const pilot: RegisteredCardConstructor = Shotgun;
    const card: unknown = new pilot(player, {code: pilot.code, type_code: 'goods'});
    if(card instanceof DrawCard) {
        card.applyPersistentEffects();
    }
    const registered = Cards[code];
    if(registered) {
        new registered(player, {code, type_code: 'dude'});
    }
    // @ts-expect-error Missing codes must be checked before construction.
    new registry[code](player, {});
    // @ts-expect-error Registered scripts require a real engine owner.
    new pilot('Alice', {});
    // @ts-expect-error Printed card data retains the known card-type identifiers.
    new pilot(player, {type_code: 'spaceship'});
    // @ts-expect-error Registry construction does not invent physical fields on DummyCard.
    card.applyPersistentEffects();
}
