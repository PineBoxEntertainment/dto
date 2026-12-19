import {player as playerFixture, spiedGame} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type Player from '../../../server/game/player.js';
import type Game from '../../../server/game/game.js';
import type {EngineDeckData} from '../../../server/game/types/physicalCards.js';
import {defined} from '../../helpers/assertions.js';
interface Fixture {
    game: WithSpies<Game, 'getDudesAtLocation'>;
    owner: Player
}
import Deck = require('../../../server/game/Deck.js');
import DudeCard = require('../../../server/game/dudecard.js');
import GoodsCard = require('../../../server/game/goodscard.js');
import SpellCard = require('../../../server/game/spellcard.js');
import DeedCard = require('../../../server/game/deedcard.js');
import OutfitCard = require('../../../server/game/outfitcard.js');
import LegendCard = require('../../../server/game/legendcard.js');
import JokerCard = require('../../../server/game/jokercard.js');
import TechniqueCard = require('../../../server/game/techniquecard.js');
import JakeSmiley = require('../../../server/game/cards/02.3-EDS/JakeSmiley.js');
import PlayingTypes = require('../../../server/game/Constants/PlayingTypes.js');

describe('Concrete cards and deck construction', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spiedGame(['on', 'removeListener', 'raiseEvent', 'getDudesAtLocation']);
        this.game.shootout = null;
        this.owner = playerFixture(this.game, 'owner');
    });

    it('prepares a missing outfit without inventing its metadata', function(this: Fixture) {
        const result = new Deck({}).prepare(this.owner);
        expect(result.outfit instanceof OutfitCard).toBe(true);
        expect(result.outfit.location).toBe('outfit');
        expect(result.outfit.getType()).toBeUndefined();
        expect(result.outfit.wealth).toBeUndefined();
        expect(result.allCards).toEqual([result.outfit]);
        expect(result.drawCards).toEqual([]);
        expect(result.starting).toBe(0);
        expect(result.legend).toBeUndefined();
    });

    it('creates distinct repeated cards and retains starting-card order', function(this: Fixture) {
        const data: EngineDeckData = {drawCards: [
            {card: {code: 'migration-a', type_code: 'goods'}, count: 3, starting: 2},
            {card: {code: 'migration-b', type_code: 'goods'}, count: 1, starting: 1}
        ]};
        const result = new Deck(data).prepare(this.owner);
        expect(result.drawCards.map(card => card.code)).toEqual(['migration-b', 'migration-a', 'migration-a', 'migration-a']);
        expect(result.drawCards.map(card => !!card.starting)).toEqual([true, true, true, false]);
        expect(new Set(result.drawCards.map(card => card.uuid)).size).toBe(4);
        expect(result.drawCards.every(card => card.location === 'draw deck')).toBe(true);
        expect(result.starting).toBe(3);
        expect(defined(data.drawCards)[0].card.starting).toBe(false);
        expect(defined(data.drawCards)[1].card.starting).toBe(true);
    });

    it('chooses every draw-card fallback and recognizes techniques', function(this: Fixture) {
        const deck = new Deck({});
        for(const [type, Constructor] of [['dude', DudeCard], ['deed', DeedCard], ['goods', GoodsCard], ['spell', SpellCard], ['joker', JokerCard]] as const) {
            const card = deck.createCard(this.owner, {type_code: type, code: 'migration-' + type});
            expect(card instanceof Constructor).toBe(true);
            expect(defined(card).location).toBe('draw deck');
        }
        const technique = deck.createCard(this.owner, {type_code: 'action', keywords: 'Technique • Tao of the Jade Rabbit'});
        expect(technique instanceof TechniqueCard).toBe(true);
        expect(deck.createCard(this.owner, {type_code: 'legend'})).toBeUndefined();
    });

    it('uses a registered script ahead of its fallback', function(this: Fixture) {
        const card = new Deck({}).createCard(this.owner, {code: JakeSmiley.code, type_code: 'dude', rank: 3});
        expect(card instanceof JakeSmiley).toBe(true);
        expect(defined(card).cardData.scripted).toBe(true);
        expect(defined(card).abilities.persistentEffects.length).toBeGreaterThan(0);
    });

    it('preserves joker and blank-text scripted flags', function(this: Fixture) {
        const deck = new Deck({});
        const joker = defined(deck.createCard(this.owner, {type_code: 'joker', rank: 12}));
        joker.value = 5;
        expect(joker.value).toBeNull();
        expect(joker.cardData.scripted).toBe(true);
        expect(joker.getMenu(this.owner)).toEqual([{method: 'discard', text: 'Discard'}]);
        expect(defined(deck.createCard(this.owner, {type_code: 'goods', text: ''})).cardData.scripted).toBe(true);
        expect(defined(deck.createCard(this.owner, {type_code: 'goods', text: 'unscripted'})).cardData.scripted).toBe(false);
    });

    it('keeps outfit and legend records reduced and in their own locations', function(this: Fixture) {
        const result = new Deck({outfit: {code: 'migration-outfit', title: 'Home', wealth: 4, text: ''},
            legend: {code: 'migration-legend', title: 'Legend', production: 1, text: ''}}).prepare(this.owner);
        expect(result.outfit.controller).toBe(this.owner);
        expect(result.outfit.cardData.text).toBeUndefined();
        expect(result.outfit.cardData.scripted).toBe(false);
        expect(result.legend instanceof LegendCard).toBe(true);
        expect(defined(result.legend).controller).toBe(this.owner);
        expect(defined(result.legend).location).toBe('legend');
        expect(result.allCards).toEqual([result.outfit, defined(result.legend)]);
    });

    it('retains the selected caster as a totem attachment result', function(this: Fixture) {
        const totem = new SpellCard(this.owner, {type_code: 'spell', keywords: 'Spirit • Totem'});
        const deed = new DeedCard(this.owner, {type_code: 'deed'});
        const caster = new DudeCard(this.owner, {type_code: 'dude', keywords: 'Shaman 1'});
        this.game.getDudesAtLocation.and.returnValue([caster]);
        expect(totem.canAttach(this.owner, deed, PlayingTypes.Shoppin)).toBe(caster);
        expect(totem.canAttach(this.owner, deed, PlayingTypes.ValidityCheck)).toBe(true);
        caster.booted = true;
        expect(totem.canAttach(this.owner, deed, PlayingTypes.Shoppin)).toBeUndefined();
    });
});
