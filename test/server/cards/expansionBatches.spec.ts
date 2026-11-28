import Nunchucks = require('../../../server/game/cards/05-IOUF/Nunchucks.js');
import SpiritTrail = require('../../../server/game/cards/05-IOUF/SpiritTrail.js');
import Event = require('../../../server/game/event.js');
import type {ScriptContext} from '../../../server/game/types/cardScripts.js';
import DogsDuster = require('../../../server/game/cards/04.3-NN/DogsDuster.js');
import ShieldOfFaith = require('../../../server/game/cards/04.1-FJ/ShieldOfFaith.js');
import FlightOfTheLepus = require('../../../server/game/cards/04.1-FJ/FlightOfTheLepus.js');
import DrArdenGillman = require('../../../server/game/cards/02.3-EDS/DrArdenGillman.js');
import TeleportationDevice = require('../../../server/game/cards/02.3-EDS/TeleportationDevice.js');
import Shootout = require('../../../server/game/gamesteps/shootout.js');
import Fetch = require('../../../server/game/cards/02.2-DD/Fetch.js');
import type Player = require('../../../server/game/player.js');
import Game = require('../../../server/game/game.js');
import DudeCard = require('../../../server/game/dudecard.js');
import SpellAction = require('../../../server/game/spellaction.js');
import BackWays = require('../../../server/game/cards/02.1-NTNR/BackWays.js');
import Forget = require('../../../server/game/cards/02.1-NTNR/Forget.js');

function fixture() {
    const game = new Game({id: 'expansion-cards', name: 'Expansion cards', owner: {username: 'Alice'}, players: {
        Alice: {id: 'alice', user: {username: 'Alice', settings: {}}}
    }});
    const [player] = game.getPlayers(); player.deck = {outfit: {title: 'Home', wealth: 5, production: 1}}; player.initialise();
    const dude = new DudeCard(player, {type_code: 'dude', title: 'Target', bullets: 2, rank: 4, influence: 1});
    dude.location = 'play area'; dude.gamelocation = player.requireOutfit().uuid;
    player.cardsInPlay.push(dude); game.allCards = [player.requireOutfit(), dude];
    return {game, player, dude};
}

describe('Converted expansion card continuations', () => {
    it('replaces a Nunchucks pull handler and preserves its event identity', () => {
        const {game, player} = fixture(); const dude = new DudeCard(player, {type_code: 'dude', keywords: 'Kung Fu 2'});
        const card = new Nunchucks(player, {type_code: 'goods'}); card.parent = dude;
        const original = jasmine.createSpy('original pull');
        const event = new Event('onCardPulled', {card: dude, value: 6, suit: 'Spades', props: {}}, original).withPayload();
        const reaction = card.abilities.reactions[0], context = reaction.createContext(event)[0];
        reaction.executeHandler(context); game.continue(); event.executeHandler();
        expect(event.value).toBe(4); expect(original).toHaveBeenCalledWith(event); expect(event.handlerReplaced).toBe(true);
    });
    it('accepts Town Square in Spirit Trails nested destination prompt', () => {
        const {game, player, dude} = fixture(); const card = new SpiritTrail(player, {type_code: 'spell'}), action = card.abilities.actions[0];
        if(!(action instanceof SpellAction)) { throw new Error('Expected spell action'); }
        spyOn(action, 'selectAnotherTarget').and.callFake((selectedPlayer: Player, context: ScriptContext, properties: Parameters<SpellAction['selectAnotherTarget']>[2]) => {
            properties.onSelect?.(selectedPlayer, dude);
        });
        spyOn(game, 'promptForLocation').and.callFake((selectedPlayer: Player, properties: Parameters<Game['promptForLocation']>[1]) => {
            properties.onSelect?.(selectedPlayer, game.townsquare.locationCard);
        });
        action.spell.onSuccess(action.createContext(player)); game.continue(); expect(dude.gamelocation).toBe('townsquare');
    });
    it('charges Dog Dusters boot cost before calling out a wanted dude', () => {
        const {game, player, dude} = fixture(); const card = new DogsDuster(player, {type_code: 'goods'}); card.parent = dude; card.location = 'play area'; game.allCards.push(card);
        const action = card.abilities.actions[0], context = action.createContext(player);
        expect(action.cost.length).toBe(1); expect(card.booted).toBe(false);
        action.resolveCosts(context); action.payCosts(context); game.continue(); expect(card.booted).toBe(true);
    });
    it('resolves Shield of Faith without an unrelated card target', () => {
        const {game, player, dude} = fixture(); const card = new ShieldOfFaith(player, {type_code: 'spell'}), action = card.abilities.actions[0];
        card.parent = dude; card.location = 'play area'; game.allCards.push(card);
        if(!(action instanceof SpellAction)) { throw new Error('Expected spell action'); }
        const context = action.createContext(player); expect(context.target).toBeUndefined();
        expect(() => action.spell.onSuccess(context)).not.toThrow(); game.continue();
        expect(card.abilityProtectCondition({card: dude, player: {}, isCasualty: false})).toBe(true);
        expect(card.abilityProtectCondition({card: dude, player, isCasualty: true})).toBeFalsy();
    });
    it('handles a collection of dudes in Flight of the Lepus', () => {
        const {game, player, dude} = fixture(); const card = new FlightOfTheLepus(player, {type_code: 'action'}), action = card.abilities.actions[0];
        dude.gamelocation = 'townsquare';
        spyOn(game, 'promptForSelect').and.callFake((promptPlayer: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
            properties.onSelect?.(promptPlayer, [dude]);
        });
        action.executeHandler(action.createContext(player)); game.continue();
        expect(dude.gamelocation).toBe(player.requireOutfit().uuid);
    });
    it('starts Dr Gillmans skill pull before requiring its result', () => {
        const {game, player, dude} = fixture();
        const card = new DrArdenGillman(player, {type_code: 'dude'}), action = card.abilities.actions.find(action => action.title === 'Shootout: Dr. Arden Gillman');
        if(!action) { throw new Error('Expected Gillman action'); }
        game.shootout = new Shootout(game, 'high noon', card, dude);
        const pull = spyOn(player, 'pullForSkill').and.stub();
        const context = Object.assign(action.createContext(player), {target: dude});
        expect(context.pull).toBeUndefined(); expect(() => action.executeHandler(context)).not.toThrow(); game.continue();
        expect(pull).toHaveBeenCalled();
    });
    it('teleports the named dude target to the named Town Square destination', () => {
        const {game, player, dude} = fixture();
        const card = new TeleportationDevice(player, {type_code: 'goods'}), action = card.abilities.actions[0];
        const context = action.createContext(player); context.pull = {pulledValue: 4, pulledSuit: 'Hearts', pulledCard: dude};
        // Target resolution retains these legacy directly addressable named fields.
        Reflect.set(context.targets, 'tDude', dude); Reflect.set(context.targets, 'tDest', game.townsquare.locationCard);
        action.executeHandler(context); game.continue(); expect(dude.gamelocation).toBe('townsquare');
    });
    it('returns Fetchs selected draw-hand card before the remainder is discarded', () => {
        const {game, player, dude} = fixture(); dude.location = 'draw hand';
        player.cardsInPlay = player.cardsInPlay.filter(card => card !== dude); player.drawHand = [dude];
        const card = new Fetch(player, {type_code: 'spell'}), action = card.abilities.actions[0];
        if(!(action instanceof SpellAction)) { throw new Error('Expected spell action'); }
        spyOn(game, 'promptForSelect').and.callFake((promptPlayer: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
            properties.onSelect?.(promptPlayer, dude);
        });
        action.spell.onSuccess(action.createContext(player)); player.discardDrawHand(); game.continue();
        expect(player.hand).toContain(dude); expect(player.discardPile).not.toContain(dude); expect(player.drawHand.length).toBe(0);
    });
    it('moves a wanted dude through Back Ways into Town Square', () => {
        const {game, player, dude} = fixture(); dude.increaseBounty(1);
        const card = new BackWays(player, {type_code: 'action'}), action = card.abilities.actions[0];
        spyOn(game, 'promptForLocation').and.callFake((promptPlayer: Player, properties: Parameters<Game['promptForLocation']>[1]) => {
            properties.onSelect?.(promptPlayer, game.townsquare.locationCard);
        });
        action.executeHandler(Object.assign(action.createContext(player), {target: dude})); game.continue();
        expect(dude.gamelocation).toBe('townsquare');
    });
    it('blanks only the selected printed ability through Forgets deferred choice', () => {
        const {game, player, dude} = fixture();
        dude.action({title: 'First', playType: 'noon', handler: () => true});
        dude.action({title: 'Second', playType: 'noon', handler: () => true});
        const first = dude.abilities.actions.find(action => action.title === 'First'), second = dude.abilities.actions.find(action => action.title === 'Second');
        if(!first || !second) { throw new Error('Expected printed actions'); }
        const card = new Forget(player, {type_code: 'spell'}), action = card.abilities.actions[0];
        card.location = 'play area'; game.allCards.push(card);
        if(!(action instanceof SpellAction)) { throw new Error('Expected spell action'); }
        spyOn(game, 'promptWithMenu').and.stub();
        const context = Object.assign(action.createContext(player), {target: dude});
        action.spell.onSuccess(context); card.blankAbility(player, 'Second');
        expect(first.cannotBeUsed).toBe(false);
        expect(second.cannotBeUsed).toBe(true);
        game.effectEngine.onRoundEnded();
        expect(second.cannotBeUsed).toBe(false);
    });
});
