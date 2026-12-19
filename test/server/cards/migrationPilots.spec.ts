import Game = require('../../../server/game/game.js');
import Deck = require('../../../server/game/Deck.js');
import DrawCard = require('../../../server/game/drawcard.js');
import DudeCard = require('../../../server/game/dudecard.js');
import type Player = require('../../../server/game/player.js');
import CardReaction = require('../../../server/game/cardreaction.js');
import SpellAction = require('../../../server/game/spellaction.js');
import TechniqueAction = require('../../../server/game/techniqueaction.js');
import TechniqueCard = require('../../../server/game/techniquecard.js');
import PlayWindow = require('../../../server/game/gamesteps/playwindow.js');
import Event = require('../../../server/game/event.js');
import DeckBuilder = require('../../helpers/DeckBuilder.js');
import Cards = require('../../../server/game/cards/index.js');
import type {EngineCardData} from '../../../server/game/types/physicalCards.js';

// The shared fixture loader reads the repository's pack JSON, as in the existing integration suite.
const data = new DeckBuilder().cardsByCode as Record<string, EngineCardData>;
const pilotCodes = ['01084', '01064', '01114', '05034', '09037', '05024', '22003', '23013'];
function fixture() {
    const game = new Game({id: 'card-pilots', name: 'Card pilots', owner: {username: 'Alice'}, players: {
        Alice: {id: 'alice', user: {username: 'Alice', settings: {}}}
    }});
    const [player] = game.getPlayers();
    player.deck = {outfit: {title: 'Home', wealth: 5, production: 1}};
    player.initialise();
    const deck = new Deck({});
    const create = (code: string) => deck.createCardForType(DrawCard, player, data[code]);
    return {game, player, create};
}

describe('Milestone 6 representative card compatibility', () => {
    it('allows Mustang to move its rider into Town Square', () => {
        const {game, player, create} = fixture();
        const mustang = create('01086');
        const dude = new DudeCard(player, {type_code: 'dude'});
        dude.location = mustang.location = 'play area'; dude.gamelocation = player.requireOutfit().uuid;
        mustang.parent = dude; dude.attachments.push(mustang);
        player.cardsInPlay.push(dude); game.allCards = [player.requireOutfit(), dude, mustang];
        const action = mustang.abilities.actions[0];
        const context = action.createContext(player); context.target = game.townsquare.locationCard;
        expect(() => action.executeHandler(context)).not.toThrow();
        game.continue();
        expect(dude.gamelocation).toBe('townsquare');
    });

    it('accepts Town Square location selections for Micah Ryse, Railroad Station and Shadow Walk', () => {
        for(const code of ['01005', '01079', '01102']) {
            const {game, player, create} = fixture();
            const source = create(code);
            const dude = source instanceof DudeCard ? source : new DudeCard(player, {type_code: 'dude'});
            dude.location = source.location = 'play area'; dude.gamelocation = player.requireOutfit().uuid;
            if(source.getType() === 'spell') {
                source.parent = dude; dude.attachments.push(source);
            }
            player.cardsInPlay.push(dude); game.allCards = [...new Set([player.requireOutfit(), dude, source])];
            const selectLocation = spyOn(game, 'promptForLocation').and.callFake((promptPlayer: Player, properties: Parameters<Game['promptForLocation']>[1]) => {
                expect(() => properties.onSelect?.(promptPlayer, game.townsquare.locationCard)).not.toThrow();
            });
            const action = source.abilities.actions[0];
            const context = action.createContext(player); context.target = dude;
            if(action instanceof SpellAction) {
                action.spell.onSuccess(context);
            } else {
                action.executeHandler(context);
            }
            game.continue();
            expect(selectLocation).toHaveBeenCalled();
        }
    });
    it('constructs every registered implementation with pack data or the two legacy placeholder records', () => {
        const {player} = fixture();
        const deck = new Deck({});
        for(const code of Object.keys(Cards)) {
            const record = data[code] || {code, type_code: 'dude' as const};
            const script = Cards[code];
            if(!script) {
                throw new Error(`Missing script ${code}`);
            }
            if(code === '') {
                // DummyCard is the pre-existing non-physical empty-code placeholder.
                const placeholder = new script(player, record);
                if(typeof placeholder !== 'object' || placeholder === null) {
                    throw new Error('Expected DummyCard instance');
                }
                expect(placeholder.constructor).toBe(script);
                continue;
            }
            const card = deck.createCardForType(DrawCard, player, record);
            expect(card instanceof DrawCard).toBe(true);
            expect(card.constructor.name).toBe(script.name);
        }
    });

    it('retains the eight pilot codes and their real ability definitions', () => {
        const {create} = fixture();
        for(const code of pilotCodes) {
            const card = create(code);
            expect(card.cardData.code).toBe(code);
            expect(card.abilities.actions.length + card.abilities.reactions.length + card.abilities.persistentEffects.length).toBeGreaterThan(0);
        }
    });

    it('only triggers Pearlys Palace for a shootout play window', () => {
        const {game, create} = fixture();
        const reaction = create('01064').abilities.reactions[0];
        const window = new PlayWindow<DrawCard, Player, Game>(game, 'shootout plays', 'Shootout play');
        expect(reaction.isTriggeredByEvent(new Event('onPlayWindowOpened', {playWindow: window}))).toBe(true);
        window.name = 'noon plays';
        expect(reaction.isTriggeredByEvent(new Event('onPlayWindowOpened', {playWindow: window}))).toBe(false);
    });

    it('keeps Soothe difficulty and its caster-first action continuation', () => {
        const {game, player, create} = fixture();
        const soothe = create('05034');
        const caster = new DudeCard(player, {type_code: 'dude'});
        const target = new DudeCard(player, {type_code: 'dude'});
        target.booted = true; soothe.parent = caster;
        caster.location = target.location = 'play area';
        const action = soothe.abilities.actions[0];
        if(!(action instanceof SpellAction)) {
            throw new Error('Expected Soothe spell action');
        }
        const context = action.createContext(player); context.target = target;
        expect(action.spell.difficulty).toBe(10);
        action.spell.onSuccess(context);
        game.continue();
        expect(caster.booted).toBe(true);
        expect(target.booted).toBe(false);
    });

    it('keeps Sifting Squirrel available as a grifter with a single human player', () => {
        const {game, player, create} = fixture();
        const squirrel = create('23013');
        squirrel.location = 'play area';
        const reaction = squirrel.abilities.reactions[0];
        if(!(reaction instanceof CardReaction)) {
            throw new Error('Expected grifter reaction');
        }
        expect(player.getOpponent().name).toBe('test player');
        expect(squirrel.hasKeyword('grifter')).toBe(true);
        const context = reaction.createContext(new Event('onGrifterPrompt', {}))[0];
        reaction.resolveCosts(context);
        reaction.payCosts(context);
        game.continue();
        expect(squirrel.booted).toBe(true);
    });

    it('recalculates Outlaw Mask influence from its wanted Town Square host', () => {
        const {game, player, create} = fixture();
        const mask = create('05024');
        const dude = new DudeCard(player, {type_code: 'dude', influence: 1});
        dude.location = mask.location = 'play area'; dude.gamelocation = 'townsquare'; dude.increaseBounty(2);
        mask.parent = dude; dude.attachments.push(mask); game.allCards = [dude, mask];
        mask.applyPersistentEffects();
        game.continue();
        expect(dude.influence).toBe(3);
        dude.increaseBounty(2); game.effectEngine.reapplyStateDependentEffects(); game.continue();
        expect(dude.influence).toBe(5);
        dude.gamelocation = 'home'; game.effectEngine.reapplyStateDependentEffects(); game.continue();
        expect(dude.influence).toBe(1);
    });

    it('preserves Lacy OMalleys card-ability restriction and Nightfall option', () => {
        const {player, create} = fixture();
        const legend = create('22003'); legend.location = 'legend';
        legend.applyPersistentEffects();
        expect(player.discardAllDuringNightfall()).toBe(true);
        expect(player.cardsCannotLeaveDiscard({ability: {isCardAbility: () => true}})).toBe(true);
        expect(player.cardsCannotLeaveDiscard({ability: {isCardAbility: () => false}})).toBe(false);
        expect(player.cardsCannotLeaveDiscard({})).toBeFalsy();
    });

    it('retains Zhu Ferocitys opposed bullet changes and remembered combo target', () => {
        const {game, player, create} = fixture();
        const technique = create('09037');
        if(!(technique instanceof TechniqueCard)) {
            throw new Error('Expected technique card');
        }
        const performer = new DudeCard(player, {type_code: 'dude', bullets: 3});
        const target = new DudeCard(player, {type_code: 'dude', bullets: 2});
        performer.location = target.location = 'play area'; game.allCards = [performer, target, technique];
        const action = technique.abilities.actions[0];
        if(!(action instanceof TechniqueAction)) {
            throw new Error('Expected technique action');
        }
        const context = Object.assign(action.createContext(player), {
            kfDude: performer, target, pull: {pulledValue: 5, pulledSuit: 'C', pulledCard: performer}
        });
        expect(action.combo?.(context)).toBe(false);
        action.onSuccess(context);
        expect(performer.bullets).toBe(4);
        expect(target.bullets).toBe(1);
        expect(technique.comboTarget).toBe(target);
        expect(action.combo?.(context)).toBe(true);
    });
});
