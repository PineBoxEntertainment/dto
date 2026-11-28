import Game = require('../../../server/game/game.js');
import DudeCard = require('../../../server/game/dudecard.js');
import GoodsCard = require('../../../server/game/goodscard.js');
import BBAttorneys = require('../../../server/game/cards/01-DTR/BBAttorneys.js');
import CharliesPlace = require('../../../server/game/cards/01-DTR/CharliesPlace.js');
import ElanderBoldman = require('../../../server/game/cards/01-DTR/ElanderBoldman.js');
import MorganResearchInstitute = require('../../../server/game/cards/01-DTR/MorganResearchInstitute.js');
import TheSloaneGang = require('../../../server/game/cards/01-DTR/TheSloaneGang.js');
import TheUnionCasino = require('../../../server/game/cards/01-DTR/TheUnionCasino.js');
import type Player = require('../../../server/game/player.js');

function fixture(twoPlayers = false) {
    const game = new Game({id: 'menu-cards', name: 'Menu cards', owner: {username: 'Alice'}, players: {
        Alice: {id: 'alice', user: {username: 'Alice', settings: {}}},
        ...(twoPlayers ? {Bob: {id: 'bob', user: {username: 'Bob', settings: {}}}} : {})
    }});
    const [player] = game.getPlayers();
    for(const participant of game.getPlayers()) {
        participant.deck = {outfit: {title: participant.name + ' home', wealth: 5, production: 1}}; participant.initialise();
    }
    const target = new DudeCard(player, {title: 'Skilled dude', type_code: 'dude', bullets: 1, keywords: 'Huckster 1'});
    target.location = 'play area'; target.gamelocation = player.requireOutfit().uuid;
    player.cardsInPlay.push(target); game.allCards = [player.requireOutfit(), target];
    spyOn(game, 'promptWithMenu').and.stub();
    return {game, player, target};
}

describe('Deferred base-set card menus', () => {
    it('resolves both Union Casino bets and awards control for a four-ghost-rock difference', () => {
        const {game, player, target} = fixture(true);
        const opponent = game.getPlayerByName('Bob');
        if(!opponent) { throw new Error('Expected second bettor'); }
        const card = new TheUnionCasino(player, {title: 'The Union Casino', type_code: 'deed'});
        card.location = 'play area';
        const action = card.abilities.actions[0], context = Object.assign(action.createContext(player), {target});
        const before = target.control || 0;
        const click = (bettor: Player, arg: string) => {
            const button = bettor.promptState.buttons.find(button => button.arg === arg);
            if(!button?.promptId) { throw new Error('Expected active bet button'); }
            game.menuButton(bettor.name, arg, button.method, button.promptId); game.continue();
        };
        action.executeHandler(context); game.continue();
        expect(player.promptState.menuTitle.trim()).toBe('Place a bet');
        for(let count = 0; count < 4; count++) { click(player, 'moreGR'); }
        click(player, 'bet');
        expect(opponent.promptState.menuTitle.trim()).toBe('Place a counter bet');
        click(opponent, 'bet');
        expect(target.control).toBe(before + 1);
        expect(player.ghostrock).toBe(1); expect(opponent.ghostrock).toBe(5);
    });
    it('keeps the original ability context and selected dude through B and B bounty choices', () => {
        const {game, player, target} = fixture(); target.increaseBounty(2);
        const card = new BBAttorneys(player, {type_code: 'deed'}); card.location = 'play area';
        const action = card.abilities.actions[0], context = Object.assign(action.createContext(player), {target});
        action.executeHandler(context); game.continue();
        expect(card.abilityContext).toBe(context);
        expect(card.abilityContext?.getCostValuesFor('boot')).toEqual([]);
        card.raise(player); game.continue(); expect(target.bounty).toBe(3);
        card.lower(player); game.continue(); expect(target.bounty).toBe(2);
    });

    it('applies Charlies Place bullet changes to the captured target', () => {
        const {game, player, target} = fixture();
        const card = new CharliesPlace(player, {type_code: 'deed'}); card.location = 'play area';
        const action = card.abilities.actions[0], context = Object.assign(action.createContext(player), {target});
        action.executeHandler(context); game.continue();
        expect(card.abilityContext).toBe(context);
        card.raise(player); expect(target.bullets).toBe(3);
        card.lower(player); expect(target.bullets).toBe(1);
    });

    it('keeps Morgan Research Institutes selected skill and target for the second menu', () => {
        const {game, player, target} = fixture();
        const card = new MorganResearchInstitute(player, {type_code: 'deed'}); card.location = 'play area';
        const action = card.abilities.actions[0], context = Object.assign(action.createContext(player), {target});
        action.executeHandler(context); game.continue();
        expect(card.abilityContext).toBe(context);
        card.raise(player, 'huckster'); expect(target.getSkillRating('huckster')).toBe(3);
        card.lower(player, 'huckster'); expect(target.getSkillRating('huckster')).toBe(1);
    });

    it('applies Elanders deferred gadget bonus only to the chosen weapon', () => {
        const {game, player, target} = fixture();
        const card = new ElanderBoldman(player, {type_code: 'dude'}); card.location = 'play area';
        const first = new GoodsCard(player, {type_code: 'goods', title: 'First weapon', keywords: 'Gadget * Weapon', bullets: 1});
        const second = new GoodsCard(player, {type_code: 'goods', title: 'Second weapon', keywords: 'Gadget * Weapon', bullets: 2});
        for(const weapon of [first, second]) { weapon.parent = target; weapon.location = 'play area'; target.attachments.push(weapon); }
        game.allCards.push(card, first, second);
        expect(target.getAttachmentsByKeywords(['Gadget', 'Weapon']).length).toBe(2);
        const action = card.abilities.actions[0], context = Object.assign(action.createContext(player), {target});
        context.pull = {pulledValue: 5, pulledSuit: 'hearts', pulledCard: target};
        action.executeHandler(context); game.continue();
        expect(card.context).toBe(context);
        card.giveBullets(player, first.uuid);
        expect(first.bullets).toBe(4); expect(second.bullets).toBe(2);
    });

    it('gives the chosen Sloane mission dude control and preserves the ghost-rock choice', () => {
        const {player, target} = fixture();
        const card = new TheSloaneGang(player, {type_code: 'outfit'});
        card.dudesOnAMission = [target];
        const before = target.control || 0, ghostrock = player.ghostrock;
        card.getControlPoint(player, target.uuid); expect(target.control).toBe(before + 1);
        card.gainGR(player, target.uuid); expect(player.ghostrock).toBe(ghostrock + 1);
    });
});
