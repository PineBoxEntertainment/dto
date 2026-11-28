import {player as playerFixture, spiedGame} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type Player from '../../../server/game/player.js';
import type Game from '../../../server/game/game.js';
import type {EngineCardData} from '../../../server/game/types/physicalCards.js';
import type {RegisteredCardConstructor} from '../../../server/game/types/cardRegistry.js';
interface Fixture {
    gameSpy: WithSpies<Game, 'getPlayers'>;
    playerSpy: Player;
    hasAncestor(cardClass: RegisteredCardConstructor, ancestor: string): boolean
}
import cards = require('../../../server/game/cards/index.js');

describe('All Cards', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['on', 'removeListener', 'addMessage', 'addEffect', 'onceConditional', 'once', 'getPlayers']);
        this.playerSpy = playerFixture(this.gameSpy);
        this.playerSpy.game = this.gameSpy;
        this.gameSpy.getPlayers.and.returnValue([]);
        this.hasAncestor = (cardClass: RegisteredCardConstructor, ancestorClassName: string) => {
            let prot: unknown = Object.getPrototypeOf(cardClass);
            while(typeof prot === 'function' && prot.name !== cardClass.name && prot.name !== ancestorClassName) {
                prot = Object.getPrototypeOf(prot);
            }
            return typeof prot === 'function' && prot.name === ancestorClassName;
        };
    });

    for(const cardClass of Object.values(cards)) {
        if(!cardClass) {
            throw new Error('Missing registered constructor');
        }
        it('should be able to create \'' + cardClass.name + '\' and set it up', function(this: Fixture) {
            // No explicit assertion - if this throws an exception it will fail
            // and give us a better stacktrace than the expect().not.toThrow()
            // assertion.
            let cardData: EngineCardData = {};
            if(this.hasAncestor(cardClass, 'SpellCard')) {
                cardData = { type_code: 'spell' };
            }
            if(this.hasAncestor(cardClass, 'TechniqueCard')) {
                cardData = { keywords: 'technique', type_code: 'action' };
            }
            new cardClass(this.playerSpy, cardData);
        });
    }
});
