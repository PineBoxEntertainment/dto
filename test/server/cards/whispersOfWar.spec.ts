import PlayWindow = require('../../../server/game/gamesteps/playwindow.js');
import AbilityDsl = require('../../../server/game/abilitydsl.js');
import JobAction = require('../../../server/game/jobaction.js');
import Game = require('../../../server/game/game.js');
import DudeCard = require('../../../server/game/dudecard.js');
import DrawCard = require('../../../server/game/drawcard.js');
import DeedCard = require('../../../server/game/deedcard.js');
import GoodsCard = require('../../../server/game/goodscard.js');
import SpellCard = require('../../../server/game/spellcard.js');
import SpellAction = require('../../../server/game/spellaction.js');
import Shootout = require('../../../server/game/gamesteps/shootout.js');
import Event = require('../../../server/game/event.js');
import HandResult = require('../../../server/game/handresult.js');
import SelectCardCost = require('../../../server/game/costs/SelectCardCost.js');
import cards = require('../../../server/game/cards/index.js');
import JsonCardSource = require('../../../server/scripts/fetchdata/JsonCardSource.js');
import paths = require('../../../server/paths.js');
import type Player = require('../../../server/game/player.js');
import { requireCard, requireDude } from '../../../server/game/types/cardScripts.js';
import TheGraveGunslinger = require('../../../server/game/cards/18-WoW/TheGraveGunslinger.js');
import TheGhostlyGun = require('../../../server/game/cards/01-DTR/TheGhostlyGun.js');

const data = new JsonCardSource(paths.resolve('dtdb-data')).getCards();
function fixture() {
    const game = new Game({ id: 'wow', name: 'WoW', owner: { username: 'Alice' }, players: {
        Alice: { id: 'alice', user: { username: 'Alice', settings: {} } }, Bob: { id: 'bob', user: { username: 'Bob', settings: {} } }
    } });
    const [player, opponent] = game.getPlayers();
    for(const participant of [player, opponent]) {
        participant.deck = { outfit: { title: participant.name + ' home', wealth: 5, production: 1, gang_code: 'neutral' } };
        participant.initialise(); participant.ghostrock = 10;
        game.allCards.push(participant.requireOutfit());
    }
    game.currentPhase = 'high noon';
    game.currentPlayWindow = new PlayWindow(game, 'high noon', 'Fixture window');
    const add = <T extends DrawCard>(card: T, location = 'townsquare'): T => {
        card.location = 'play area'; card.gamelocation = location;
        card.controller.cardsInPlay.push(card); game.allCards.push(card);
        if(card instanceof DudeCard) {
            game.findLocation(location)?.addDude(card);
        }
        return card;
    };
    const dude = add(new DudeCard(player, { type_code: 'dude', title: 'Friendly', bullets: 2, influence: 1, rank: 4, upkeep: 2, shooter: 'Draw' }));
    const enemy = add(new DudeCard(opponent, { type_code: 'dude', title: 'Enemy', bullets: 3, influence: 2, rank: 5, shooter: 'Stud' }));
    const make = (code: string, owner = player) => {
        const Constructor = cards[code], cardData = data.find(card => card.code === code);
        if(!Constructor || !cardData) {
            throw new Error('Missing card ' + code);
        }
        return add(requireCard(new Constructor(owner, cardData)));
    };
    const shootout = () => {
        const shootout = new Shootout(game, 'high noon', dude, enemy, { isSimulation: true });
        game.shootout = shootout; shootout.round = 1; player.casualties = 5; opponent.casualties = 5;
        shootout.leaderPosse.addToPosse(dude); shootout.opposingPosse?.addToPosse(enemy);
        return shootout;
    };
    const attach = <T extends DrawCard>(attachment: T, parent: DrawCard): T => {
        attachment.parent = parent; parent.attachments.push(attachment); attachment.applyPersistentEffects(); game.continue(); return attachment;
    };
    const action = (card: DrawCard, target?: DrawCard, index = 0) => {
        const ability = card.abilities.actions[index], context = ability.createContext(card.controller);
        if(target) {
            context.target = target;
        }
        ability.executeHandler(context); game.continue(); return context;
    };
    const cast = (card: DrawCard, target?: DrawCard, total = 20) => {
        const ability = card.abilities.actions[0];
        if(!(ability instanceof SpellAction)) {
            throw new Error('Expected a spell');
        }
        const context = ability.createContext(card.controller); context.target = target; context.totalPullValue = total;
        const difficulty = ability.spell.difficulty;
        context.difficulty = typeof difficulty === 'function' ? difficulty(context) : difficulty;
        ability.spell.onSuccess(context); game.continue(); return context;
    };
    const react = (card: DrawCard, event: Parameters<DrawCard['abilities']['reactions'][number]['createContext']>[0], index = 0, target?: DrawCard) => {
        const ability = card.abilities.reactions[index], context = ability.createContext(event)[0];
        if(target) {
            context.target = target;
        }
        ability.executeHandler(context); game.continue(); return context;
    };
    const select = (selection: DrawCard | DrawCard[]) => spyOn(game, 'promptForSelect').and.callFake((chooser: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
        properties.onSelect?.(chooser, selection);
    });
    const refresh = () => {
        game.raiseEvent('wowFixtureStateChanged', {}); game.continue();
    };
    return { game, player, opponent, dude, enemy, add, make, shootout, attach, action, cast, react, select, refresh };
}
function cheatin(player: Player, illegal: boolean, rank = 5) {
    player.handResult = new HandResult();
    player.handResult.handRank = { rank, rankName: 'Fixture', jokerMod: 0, cheatin: illegal };
}

describe('Whispers of War abilities', () => {
    it('keeps Facing Yer Demons bonuses after attaching cards, stacks them, and expires them at round end', () => {
        const { game, make, dude, enemy, player, add, attach, action, refresh } = fixture();
        const facing = make('26057');
        action(facing, dude); action(make('26057'), dude);
        expect(dude.bullets).toBe(6); expect(dude.calloutRefusalDiscardCost).toBe(2);
        expect(enemy.calloutRefusalDiscardCost).toBe(0);
        attach(add(new GoodsCard(player, { type_code: 'goods' })), dude); refresh();
        expect(dude.bullets).toBe(6); expect(dude.calloutRefusalDiscardCost).toBe(2);
        const snapshot = dude.createSnapshot();
        expect(snapshot.calloutRefusalDiscardCost).toBe(2);
        game.effectEngine.onRoundEnded();
        expect(dude.bullets).toBe(2); expect(dude.calloutRefusalDiscardCost).toBe(0);
        expect(snapshot.calloutRefusalDiscardCost).toBe(2);
    });
    it('gives Wong Kung Fu for the opposing posse even when he is not participating', () => {
        const { game, make, shootout, opponent, add, refresh } = fixture(), fight = shootout(), wong = requireDude(make('26002'));
        wong.applyPersistentEffects(); game.continue(); expect(wong.isParticipating()).toBe(false); expect(wong.getKungFuRating()).toBe(1);
        const extra = add(new DudeCard(opponent, { type_code: 'dude' })); fight.opposingPosse?.addToPosse(extra); refresh(); expect(wong.getKungFuRating()).toBe(2);
        game.shootout = null; refresh(); expect(wong.getKungFuRating()).toBe(0);
    });
    it('limits Piotr and Calamity Jane once per shootout, with the correct discard costs', () => {
        const { game, make, shootout, attach, add, player, action, enemy } = fixture(); shootout();
        const piotr = requireDude(make('26004')), miracle = attach(add(new SpellCard(player, { type_code: 'spell', keywords: 'Miracle' })), piotr);
        expect(piotr.abilities.actions[0].canPayCosts(piotr.abilities.actions[0].createContext(player))).toBe(true);
        action(piotr); expect(piotr.isStud()).toBe(true); expect(piotr.bullets).toBe(Number(piotr.cardData.bullets) + 1);
        expect(piotr.abilities.actions[0].usage.isUsed()).toBe(true);
        piotr.abilities.actions[0].registerEvents(); game.emit('onShootoutRoundFinished', {}); expect(piotr.abilities.actions[0].usage.isUsed()).toBe(true);
        game.emit('onShootoutPhaseFinished', {}); expect(piotr.abilities.actions[0].usage.isUsed()).toBe(false);
        const jane = make('26027'), club = new DrawCard(player, { type_code: 'action', suit: 'Clubs' }); club.location = 'hand'; player.hand = [club]; game.allCards.push(club);
        expect(jane.abilities.actions[0].canPayCosts(jane.abilities.actions[0].createContext(player))).toBe(true);
        AbilityDsl.effects.setSuit('Hearts', club.uuid).apply(club); expect(jane.abilities.actions[0].canPayCosts(jane.abilities.actions[0].createContext(player))).toBe(false);
        action(jane, enemy); expect(enemy.bullets).toBe(1); expect(miracle.parent).toBe(piotr);
    });
    it('charges Fort 51 both boot costs and permits an equal-influence bounty target', () => {
        const { game, make, player, enemy, add, select, react } = fixture(), fort = make('26001');
        const gadget = add(new GoodsCard(player, { type_code: 'goods', keywords: 'Gadget 5 • Weapon', cost: 2 }));
        gadget.cost = 1;
        const ability = fort.abilities.actions[0], context = ability.createContext(player);
        expect(ability.canPayCosts(context)).toBe(true); fort.booted = true; expect(ability.canPayCosts(context)).toBe(false); fort.booted = false;
        select(enemy); react(fort, new Event('onGadgetInvented', { gadget, scientist: requireDude(add(new DudeCard(player, { type_code: 'dude' }))), context: { player } }).withPayload());
        expect(enemy.bounty).toBe(1); expect(game.shootout).toBeNull();
    });
    it('reduces Pianogeists upkeep only at an opposing home and moves before booting a dude there', () => {
        const { game, player, opponent, make, enemy, action, select, refresh } = fixture(), piano = requireDude(make('26005'));
        piano.gamelocation = opponent.requireOutfit().uuid; piano.applyPersistentEffects(); game.continue(); const discounted = Number(piano.upkeep);
        piano.gamelocation = player.requireOutfit().uuid; refresh(); expect(Number(piano.upkeep)).toBe(discounted + 1);
        opponent.ghostrock = player.ghostrock + 1; enemy.gamelocation = opponent.requireOutfit().uuid; select(enemy); action(piano, opponent.requireOutfit());
        expect(piano.gamelocation).toBe(opponent.requireOutfit().uuid); expect(enemy.booted).toBe(true);
    });
    it('checks Sterling and his target are together at Nightfall rather than when the ability resolves', () => {
        for(const together of [false, true]) {
            const { game, make, enemy, action } = fixture(), sterling = make('26006'); action(sterling, enemy);
            if(!together) {
                enemy.gamelocation = 'elsewhere';
            }
            game.emit('onNightfallUnbooting', {}); game.continue(); expect(!!enemy.options.contains('doesNotUnbootAtNightfall')).toBe(together);
            game.effectEngine.onRoundEnded(); expect(!!enemy.options.contains('doesNotUnbootAtNightfall')).toBe(false);
        }
    });
    it('lets Dolly add a use even to a deed ability that has not been used yet, and expires the extra use', () => {
        const { game, make, player, add, action } = fixture(), dolly = make('26007'), deed = add(new DeedCard(player, { type_code: 'deed' }));
        deed.action({ title: 'Test deed ability', playType: 'noon', handler: () => true }); dolly.gamelocation = deed.uuid; deed.booted = true;
        spyOn(dolly, 'isAtDeed').and.returnValue(true); spyOnProperty(dolly, 'locationCard', 'get').and.returnValue(deed);
        action(dolly); expect(deed.booted).toBe(false); expect(deed.abilities.actions[0].usage.limit).toBe(2);
        game.effectEngine.onRoundEnded(); expect(deed.abilities.actions[0].usage.limit).toBe(1);
    });
    it('retrieves a non-Gadget Horse from discard and then asks for a discard', () => {
        const { game, make, player, add, action } = fixture(), dwight = make('26008'), horse = add(new GoodsCard(player, { type_code: 'goods', keywords: 'Horse' }));
        horse.location = 'discard pile'; player.discardPile = [horse];
        const discard = spyOn(player, 'discardFromHand').and.stub(); action(dwight, horse);
        expect(player.hand).toContain(horse); expect(discard).toHaveBeenCalled();
        expect(game.shootout).toBeNull();
    });
    it('makes only Hucksters in Noah and Jonahs home posse studs', () => {
        const { game, make, player, dude, enemy, shootout, refresh } = fixture(), fight = shootout(), twins = requireDude(make('26009'));
        dude.addKeyword('Huckster 1'); fight.leaderPosse.addToPosse(twins); fight.gamelocation = player.requireOutfit().uuid;
        twins.applyPersistentEffects(); game.continue(); expect(dude.isStud()).toBe(true); expect(twins.hasKeyword('Huckster')).toBe(false);
        fight.gamelocation = 'townsquare'; refresh(); expect(dude.isStud()).toBe(false); expect(enemy.isStud()).toBe(true);
    });
    it('reuses The Ghostly Guns draw-hand menus and adds a paid, booted shootout entrance', () => {
        const { game, player, make, shootout } = fixture(); shootout(); const grave = make('26010');
        expect(grave instanceof TheGhostlyGun).toBe(true); expect(grave instanceof TheGraveGunslinger).toBe(true);
        const play = grave.abilities.playActions[0]; grave.location = 'hand'; player.cardsInPlay = player.cardsInPlay.filter(card => card !== grave); player.hand.push(grave);
        const context = play.createContext(player); expect(play.canPayCosts(context)).toBe(true); player.ghostrock = 0; expect(play.canPayCosts(context)).toBe(false); player.ghostrock = 10;
        play.executeHandler(context); game.continue(); expect(grave.location).toBe('play area'); expect(grave.booted).toBe(true); expect(grave.isParticipating()).toBe(true);
        expect(grave.abilities.actions[0].canPayCosts(grave.abilities.actions[0].createContext(player))).toBe(false);
    });
    it('applies Gabrielles current bullet and influence reductions through the shootout', () => {
        const { game, make, shootout, enemy, action } = fixture(); shootout(); const gabrielle = make('26011'); gabrielle.bullets = 2; gabrielle.influence = 1;
        action(gabrielle, enemy); expect(enemy.bullets).toBe(1); expect(enemy.influence).toBe(1);
        gabrielle.bullets = 4; expect(enemy.bullets).toBe(1); game.effectEngine.onShootoutPhaseFinished(); expect(enemy.bullets).toBe(3); expect(enemy.influence).toBe(2);
    });
    it('shuffles the Resurrectionists chosen Abomination from Boot Hill into the deck', () => {
        const { make, player, add, react } = fixture(), card = make('26012'), abomination = add(new DudeCard(player, { type_code: 'dude', keywords: 'Abomination' }));
        abomination.location = 'dead pile'; player.deadPile = [abomination]; react(card, new Event('onCardEntersPlay', { card, player }).withPayload(), 0, abomination);
        expect(abomination.location).toBe('draw deck'); expect(player.deadPile).not.toContain(abomination); expect(player.drawDeck).toContain(abomination);
    });
    it('lets Jett boot an opposing attachment before leaving the posse, including when discarded', () => {
        const { game, make, enemy, opponent, add, attach, shootout, react } = fixture(), fight = shootout(), jett = make('26013');
        const goods = attach(add(new GoodsCard(opponent, { type_code: 'goods' })), enemy); jett.location = 'discard pile';
        const reaction = jett.abilities.reactions[0]; expect(reaction.location).toContain('discard pile'); expect(reaction.eventType).toBe('beforereaction');
        react(jett, new Event('onDudeLeftPosse', { card: requireDude(jett), shootout: fight }).withPayload(), 0, goods); expect(goods.booted).toBe(true); expect(game.shootout).toBe(fight);
    });
    it('allows Mahpiya to discard an owned Spirit even if the opponent controls it', () => {
        const { game, make, player, opponent, add, attach, select, action } = fixture(), mahpiya = make('26015'), spirit = attach(add(new SpellCard(player, { type_code: 'spell', keywords: 'Spirit' })), mahpiya);
        spirit.controller = opponent; const ability = mahpiya.abilities.actions[0], context = ability.createContext(player), cost = ability.cost[0];
        expect(cost.canPay(context)).toBe(true); select(spirit); const result = cost.resolve?.(context); expect(result?.resolved).toBe(true);
        cost.pay(context); game.continue(); expect(spirit.location).toBe('discard pile'); action(mahpiya); expect(requireDude(mahpiya).isStud()).toBe(true);
    });
    it('gives Rafi a permanent bullet after an opposing posse member is aced', () => {
        const { game, make, enemy, shootout, react } = fixture(), fight = shootout(), rafi = requireDude(make('26017')); fight.leaderPosse.addToPosse(rafi);
        enemy.location = 'dead pile'; enemy.shootoutStatus = 'none'; const before = Number(rafi.bullets);
        react(rafi, new Event('onCardAced', { card: enemy, originalLocation: 'play area', canPrevent: true, fromPosse: true }).withPayload());
        expect(rafi.bullets).toBe(before + 1); game.effectEngine.onRoundEnded(); expect(rafi.bullets).toBe(before + 1);
    });
    it('draws exactly one card for Mateos bounty reaction', () => {
        const { make, player, add, react } = fixture(), mateo = make('26021'), top = add(new DrawCard(player, { type_code: 'action' })); top.location = 'draw deck'; player.drawDeck = [top];
        react(mateo, new Event('onCardBountyAdded', { card: mateo, bounty: 1, maxAmount: 99, reason: 'default' }).withPayload()); expect(player.hand).toEqual([top]);
    });
    it('lets Len reattach an invented Weapon to a nearby booted dude and separately unboot for Experimental', () => {
        const { make, player, add, dude, attach, react } = fixture(), len = make('26024'), gadget = attach(add(new GoodsCard(player, { type_code: 'goods', keywords: 'Gadget 5 • Weapon • Experimental' })), len);
        dude.booted = true; len.booted = true;
        const event = new Event('onGadgetInvented', { gadget, scientist: requireDude(len), context: { player } }).withPayload();
        react(len, event, 0, dude); expect(gadget.parent).toBe(dude); expect(len.attachments).not.toContain(gadget); react(len, event, 1); expect(len.booted).toBe(false);
    });
    it('updates Tsurugis and Blind Marys conditional attachment bonuses', () => {
        const { game, player, make, add, attach, refresh } = fixture(), tsurugi = make('26025'), mary = requireDude(make('26026')), blade = attach(add(new GoodsCard(player, { type_code: 'goods', keywords: 'Melee • Weapon' })), tsurugi);
        const base = Number(tsurugi.bullets); tsurugi.applyPersistentEffects(); mary.applyPersistentEffects(); game.continue(); expect(tsurugi.bullets).toBe(base + 2); expect(mary.isStud()).toBe(false);
        const sidekick = attach(add(new GoodsCard(player, { type_code: 'goods', keywords: 'Gadget 5 • Sidekick' })), mary); refresh(); expect(mary.isStud()).toBe(true);
        tsurugi.removeAttachment(blade); mary.removeAttachment(sidekick); refresh(); expect(tsurugi.bullets).toBe(base); expect(mary.isStud()).toBe(false);
    });
    it('triggers Red Tears only for a Totem planted at his location', () => {
        const { make, player, add } = fixture(), red = make('26029'), totem = add(new SpellCard(player, { type_code: 'spell', keywords: 'Spirit • Totem' }));
        const target = player.requireOutfit(), event = new Event('onCardAttached', { attachment: totem, target }).withPayload(), reaction = red.abilities.reactions[0];
        expect(reaction.isTriggeredByEvent(event)).toBe(false); red.gamelocation = target.uuid; expect(reaction.isTriggeredByEvent(event)).toBe(true);
    });
    it('limits Empire Bakerys upkeep reduction to the Upkeep phase', () => {
        const { game, make, dude, react } = fixture(), bakery = make('26030'); const upkeep = Number(dude.upkeep);
        react(bakery, new Event('onPhaseStarted', { phase: 'upkeep' }).withPayload(), 0, dude); expect(dude.upkeep).toBe(upkeep - 1);
        game.effectEngine.onPhaseEnded({ phase: 'upkeep' }); expect(dude.upkeep).toBe(upkeep);
    });
    it('replaces a discarded casualty with a return to hand while still paying bounty', () => {
        const { game, make, player, dude, opponent, react } = fixture(), office = make('26032'), original = jasmine.createSpy('discard handler');
        dude.increaseBounty(2); const initial = opponent.ghostrock;
        const event = new Event('onCardDiscarded', { card: dude, originalLocation: 'play area', originalGameLocation: dude.gamelocation, isCasualty: true }, original).withPayload();
        react(office, event); game.queueSimpleStep(() => {
            event.executeHandler();
        }); game.continue(); expect(original).not.toHaveBeenCalled(); expect(dude.location).toBe('hand'); expect(player.hand).toContain(dude); expect(opponent.ghostrock).toBe(initial + 2);
    });
    it('moves the Ranchs rider home without booting them', () => {
        const { make, dude, player, action } = fixture(), ranch = make('26033'); action(ranch, dude); expect(dude.gamelocation).toBe(player.requireOutfit().uuid); expect(dude.booted).toBe(false);
    });
    it('weakens both players Abominations at Langrishe Theater and removes the penalty after they leave', () => {
        const { game, make, dude, enemy, refresh } = fixture(), theater = make('26034'); dude.addKeyword('Abomination'); enemy.addKeyword('Abomination'); dude.gamelocation = theater.uuid; enemy.gamelocation = theater.uuid;
        theater.applyPersistentEffects(); game.continue(); expect(dude.bullets).toBe(1); expect(enemy.bullets).toBe(2); enemy.gamelocation = 'townsquare'; refresh(); expect(enemy.bullets).toBe(3);
    });
    it('gives Sunday Best influence only while production is being received', () => {
        const { make, game, player, opponent, dude, attach, react, refresh } = fixture();
        const best = attach(make('26037'), dude);
        const base = Number(dude.influence);
        game.currentPhase = 'production'; refresh(); expect(dude.influence).toBe(base + 3);
        const event = new Event('onPhaseStarted', { phase: 'production' }).withPayload();
        react(best, event, 0, opponent.requireOutfit());
        expect(dude.gamelocation).toBe(opponent.requireOutfit().uuid);
        expect(dude.booted).toBe(false);
        expect(player).toBe(dude.controller);
        game.currentPhase = 'upkeep'; refresh(); expect(dude.influence).toBe(base);
    });
    it('does not increase casualties with Log-o-Matic in round one', () => {
        const { make, shootout, player, opponent, action } = fixture(), fight = shootout(), log = make('26040'), ability = log.abilities.actions[0];
        expect(ability.condition?.(ability.createContext(player))).toBe(false); fight.round = 2; expect(ability.condition?.(ability.createContext(player))).toBe(true);
        const before = opponent.casualties; action(log); expect(opponent.casualties).toBe(before + 1);
    });
    it('gives Penny Farthing influence only in town square', () => {
        const { make, dude, attach, refresh } = fixture(), before = Number(dude.influence); attach(make('26041'), dude); expect(dude.influence).toBe(before + 1); dude.gamelocation = 'elsewhere'; refresh(); expect(dude.influence).toBe(before);
    });
    it('discards Negentropic Pylon at Sundown only on a club', () => {
        for(const suit of ['Clubs', 'Hearts']) {
            const { game, make, player, react } = fixture(), pylon = make('26042');
            const pulled = new DrawCard(player, {type_code: 'action', suit, rank: 7});
            pulled.location = 'draw deck';
            player.drawDeck.push(pulled);
            react(pylon, new Event('onAtStartOfSundown', {}).withPayload());
            game.continue();
            expect(pylon.location).toBe(suit === 'Clubs' ? 'discard pile' : 'play area');
            expect(pulled.location).toBe('discard pile');
        }
    });
    it('has the Royals Hoyle discard from the opponent, prevent one casualty, and reward a Huckster', () => {
        const { make, player, opponent, dude, attach, shootout, action } = fixture(); shootout(); dude.addKeyword('Huckster 0'); const hoyle = attach(make('26043'), dude);
        const discard = spyOn(opponent, 'discardFromHand').and.stub(), before = player.casualties;
        const top = new DrawCard(player, { type_code: 'action' }); top.location = 'draw deck'; player.drawDeck = [top];
        action(hoyle); expect(discard).toHaveBeenCalled(); expect(player.casualties).toBe(before - 1); expect(player.hand).toContain(top);
    });
    it('requires a Hoyle discard when the cheatin player can pay and continues when they cannot', () => {
        const {make, game, player, opponent, dude, attach, shootout, action} = fixture();
        shootout();
        const hoyle = attach(make('26043'), dude);
        const discard = new DrawCard(opponent, {type_code: 'action'});
        discard.location = 'hand';
        opponent.hand.push(discard);
        const prompt = spyOn(game, 'promptForSelect').and.callFake((chooser: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
            expect(chooser).toBe(opponent);
            expect(properties.onCancel?.(chooser)).toBe(false);
            expect(properties.onSelect?.(chooser, [discard])).toBe(true);
        });
        action(hoyle);
        expect(discard.location).toBe('discard pile');
        expect(player.casualties).toBe(4);
        prompt.and.callFake((chooser: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
            expect(properties.onCancel?.(chooser)).toBe(true);
        });
        action(hoyle);
        expect(player.casualties).toBe(3);
    });
    it('sends Clear Outs target home without booting unless the pull succeeds by six', () => {
        for(const margin of [0, 5, 6]) {
            const { make, enemy, opponent, cast } = fixture(), spell = make('26045'), grit = Number(enemy.getGrit({}));
            cast(spell, enemy, grit + margin); expect(enemy.gamelocation).toBe(opponent.requireOutfit().uuid); expect(enemy.booted).toBe(margin >= 6);
        }
    });
    it('cancels Alone in the Dark on every affected dude when the entire posse becomes affected', () => {
        const { make, opponent, add, shootout, enemy, cast, game } = fixture(), fight = shootout(), extra = add(new DudeCard(opponent, { type_code: 'dude' })); fight.opposingPosse?.addToPosse(extra);
        cast(make('26046'), enemy); expect(enemy.options.contains('doesNotProvideBulletRatings')).toBe(true); expect(enemy.cannotBeChosenAsCasualty()).toBe(true);
        cast(make('26046'), extra); expect(enemy.options.contains('doesNotProvideBulletRatings')).toBe(false); expect(extra.cannotBeChosenAsCasualty()).toBe(false);
        expect(game.effectEngine.effects.some(effect => effect.effect.title?.startsWith('Alone in the Dark:'))).toBe(false);
    });
    it('also cancels Alone in the Dark when the last unaffected dude leaves, and expires at round end', () => {
        const { make, opponent, add, shootout, enemy, cast, game } = fixture(), fight = shootout(), extra = add(new DudeCard(opponent, { type_code: 'dude' })); fight.opposingPosse?.addToPosse(extra);
        cast(make('26046'), enemy); fight.opposingPosse?.removeFromPosse(extra); game.emit('onDudeLeftPosse', new Event('onDudeLeftPosse', { card: extra, shootout: fight }).withPayload());
        expect(enemy.cannotBeChosenAsCasualty()).toBe(false);
        fight.opposingPosse?.addToPosse(extra); cast(make('26046'), enemy); game.effectEngine.onShootoutRoundFinished(); expect(enemy.cannotBeChosenAsCasualty()).toBe(false);
    });
    it('gives Chastises wanted target both penalties until the end of the turn', () => {
        const { make, enemy, cast, game } = fixture(); cast(make('26047'), enemy); expect(enemy.influence).toBe(1); expect(enemy.bullets).toBe(2);
        game.effectEngine.onRoundEnded(); expect(enemy.influence).toBe(2); expect(enemy.bullets).toBe(3);
    });
    it('boots the Fellowship selections and makes them studs for the shootout', () => {
        const { make, dude, select, cast, shootout, game } = fixture(); shootout(); select([dude]); cast(make('26048')); expect(dude.booted).toBe(true); expect(dude.isStud()).toBe(true);
        game.effectEngine.onShootoutPhaseFinished(); expect(dude.isStud()).toBe(false);
    });
    it('triggers Vengeful Pack only when discarded as a casualty in the current round', () => {
        const { make, dude, cast, shootout, game, player } = fixture(); shootout(); const pack = make('26049'), token = requireDude(make('26004'));
        const place = spyOn(player, 'placeToken').and.returnValue(token); cast(pack); game.emit('onCardDiscarded', new Event('onCardDiscarded', { card: dude, isCasualty: true }).withPayload()); expect(place).not.toHaveBeenCalled();
        game.emit('onCardDiscarded', new Event('onCardDiscarded', { card: pack, isCasualty: true }).withPayload()); game.continue(); expect(place).toHaveBeenCalledTimes(1); expect(token.isParticipating()).toBe(true);
        game.emit('onCardDiscarded', new Event('onCardDiscarded', { card: pack, isCasualty: true }).withPayload()); expect(place).toHaveBeenCalledTimes(1);
    });
    it('has Bones prevent sending either posse home and weaken only non-Shamans', () => {
        const { make, dude, enemy, shootout, game, cast, refresh, attach } = fixture(); shootout(); dude.addKeyword('Shaman 1'); const bones = attach(make('26050'), dude); game.continue();
        expect(dude.allowGameAction('sendHome')).toBe(false); expect(enemy.allowGameAction('sendHome')).toBe(false); cast(bones); expect(dude.bullets).toBe(2); expect(enemy.bullets).toBe(2);
        bones.parent = null; refresh(); expect(enemy.allowGameAction('sendHome')).toBe(true);
    });
    it('reduces Hickoks Revenge cost only against a Dead Mans Hand and enhances the token', () => {
        const { make, player, opponent, shootout, action, game } = fixture(); shootout(); cheatin(opponent, false, 11); const revenge = make('26052'), token = requireDude(make('26004'));
        revenge.location = 'hand'; revenge.applyAnyLocationPersistentEffects(); game.continue(); const context = revenge.abilities.actions[0].createContext(player);
        expect(player.getReducedCost('play', revenge, context)).toBe(Math.max(0, Number(revenge.cost) - 2));
        const before = Number(token.bullets), casualties = player.casualties; spyOn(player, 'placeToken').and.returnValue(token); action(revenge); expect(token.bullets).toBe(before + 2); expect(player.casualties).toBe(casualties - 3);
    });
    it('checks Horse callout targets before choosing a boot cost, then restricts the Horse payment', () => {
        const { make, player, add, dude, enemy } = fixture(), action = make('26054'), horse = add(new GoodsCard(player, { type_code: 'goods', keywords: 'Horse', rank: 6 })); horse.parent = dude; dude.attachments.push(horse);
        const ability = action.abilities.actions[0], context = ability.createContext(player); expect(ability.targets[0].selector.canTarget(enemy, context)).toBe(true);
        enemy.value = 6; expect(ability.targets[0].selector.canTarget(enemy, context)).toBe(false); enemy.value = 5;
        context.target = enemy; const cost = ability.cost[0]; expect(cost instanceof SelectCardCost).toBe(true); expect(cost.canPay(context)).toBe(true); horse.value = 5; expect(cost.canPay(context)).toBe(false);
    });
    it('compares posse sizes at reveal for Against the Odds and expires the bonus each round', () => {
        const { make, opponent, player, add, shootout, game, action } = fixture(), fight = shootout(); cheatin(player, false); action(make('26059'));
        const extra = add(new DudeCard(opponent, { type_code: 'dude' })); fight.opposingPosse?.addToPosse(extra); game.emit('onDrawHandsRevealed', new Event('onDrawHandsRevealed', { shootout: fight }).withPayload()); game.continue(); expect(player.rankModifier).toBe(1);
        game.effectEngine.onShootoutRoundFinished(); expect(player.rankModifier).toBe(0);
    });
    it('allows Stand Together to unboot friendly dudes outside the shootout', () => {
        const { make, dude, player, add, shootout, select, action } = fixture(); shootout(); const remote = add(new DudeCard(player, { type_code: 'dude' }), 'elsewhere'); remote.booted = true;
        select([remote]); action(make('26060'), dude); expect(remote.booted).toBe(false);
    });
    it('calls out only at a Saloon and lets Mr. Outang boot a remotely controlled Saloon for bullets', () => {
        const { game, make, player, add, action } = fixture(), outang = make('26003'), saloon = add(new DeedCard(player, { type_code: 'deed', keywords: 'Saloon' }));
        const noon = outang.abilities.actions[0], context = noon.createContext(player); expect(noon.condition?.(context)).toBe(false);
        spyOnProperty(outang, 'locationCard', 'get').and.returnValue(saloon); expect(noon.condition?.(context)).toBe(true);
        const bullet = Number(outang.bullets); action(outang, undefined, 1); expect(outang.bullets).toBe(bullet + 1); expect(game.allCards).toContain(saloon);
    });
    it('lets Iris boot a second opposing card only when the opponent is cheatin', () => {
        for(const illegal of [false, true]) {
            const { make, player, opponent, enemy, add, attach, shootout, select, action } = fixture(); shootout(); cheatin(opponent, illegal);
            const iris = make('26018'), attachment = attach(add(new GoodsCard(opponent, { type_code: 'goods' })), enemy); enemy.increaseBounty(1);
            select(attachment); action(iris, enemy); expect(enemy.booted).toBe(true); expect(attachment.booted).toBe(illegal); expect(player.ghostrock).toBe(10);
        }
    });
    it('rejects Nat Wrights ranged Weapon as payment, and permits his Melee Weapon', () => {
        const { make, player, add, attach } = fixture(), nat = make('26019'), weapon = attach(add(new GoodsCard(player, { type_code: 'goods', keywords: 'Weapon' })), nat), ability = nat.abilities.actions[0], context = ability.createContext(player);
        expect(ability.canPayCosts(context)).toBe(false); weapon.addKeyword('Melee'); expect(ability.canPayCosts(context)).toBe(true); weapon.booted = true; expect(ability.canPayCosts(context)).toBe(false);
    });
    it('requires Abigail to reveal cheatin before discarding an opposing attachment', () => {
        const { make, player, opponent, enemy, add, attach, shootout, action } = fixture(); shootout(); const abigail = make('26022'), goods = attach(add(new GoodsCard(opponent, { type_code: 'goods' })), enemy), ability = abigail.abilities.actions[0];
        cheatin(player, false); expect(ability.condition?.(ability.createContext(player))).toBe(false); cheatin(player, true); expect(ability.condition?.(ability.createContext(player))).toBe(true);
        action(abigail, goods); expect(goods.location).toBe('discard pile'); expect(enemy.attachments).not.toContain(goods);
    });
    it('has Bai Long Tea Shop select zero influence dudes from adjacent locations regardless of controller', () => {
        const { make, player, enemy, game } = fixture(), tea = make('26031'), ability = tea.abilities.actions[0], context = ability.createContext(player);
        spyOn(enemy, 'isAdjacent').and.returnValue(true); enemy.influence = 0; expect(ability.targets[0].selector.canTarget(enemy, context)).toBe(true);
        enemy.influence = 1; expect(ability.targets[0].selector.canTarget(enemy, context)).toBe(false); expect(game.getPlayers().length).toBe(2);
    });
    it('has Steel Swarm make the opponent boot any of their dudes and boot an opposing shootout dude as well', () => {
        const { make, game, player, opponent, enemy, add, shootout, action } = fixture(); shootout(); const swarm = make('26039'), outside = add(new DudeCard(opponent, { type_code: 'dude' }), 'elsewhere');
        spyOn(game, 'promptForSelect').and.callFake((chooser: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
            properties.onSelect?.(chooser, chooser === opponent ? outside : enemy);
        });
        action(swarm); expect(outside.booted).toBe(true); expect(enemy.booted).toBe(true); expect(player.casualties).toBe(3);
    });
    it('boots only dudes actually moved by Dinglers Dirigible on a club pull', () => {
        const { make, game, player, dude, add, select } = fixture(), dirigible = make('26044'), blocked = add(new DudeCard(player, { type_code: 'dude' }));
        spyOn(blocked, 'allowGameAction').and.callFake((action: string) => action !== 'moveDude'); select([dude, blocked]);
        const pulled = new DrawCard(player, {type_code: 'action', suit: 'Clubs', rank: 7});
        pulled.location = 'draw deck';
        player.drawDeck.push(pulled);
        game.once('onCardPulled', () => {
            expect(dude.gamelocation).toBe(player.requireOutfit().uuid);
            expect(blocked.gamelocation).toBe('townsquare');
        });
        const ability = dirigible.abilities.actions[0], context = ability.createContext(player); context.target = player.requireOutfit();
        ability.executeHandler(context); game.continue(); expect(dude.gamelocation).toBe(player.requireOutfit().uuid); expect(dude.booted).toBe(true); expect(blocked.gamelocation).toBe('townsquare'); expect(blocked.booted).toBe(false); expect(pulled.location).toBe('discard pile');
    });
    it('has STAMPEDE boot every dude in town square and remove adjacency in both directions for one turn', () => {
        const { make, game, player, opponent, dude, enemy } = fixture(), stampede = make('26058'), ability = stampede.abilities.actions[0];
        if(!(ability instanceof JobAction)) {
            throw new Error('Expected job');
        }
        expect(game.townsquare.isAdjacent(player.requireOutfit().uuid)).toBe(true);
        ability.onSuccess?.({ leader: dude, mark: game.townsquare.locationCard }, ability.createContext(player)); game.continue();
        expect(dude.booted).toBe(true); expect(enemy.booted).toBe(true); expect(game.townsquare.isAdjacent(player.requireOutfit().uuid)).toBeFalsy(); expect(opponent.requireOutfit().getGameLocation()?.isAdjacent('townsquare')).toBeFalsy();
        game.effectEngine.onRoundEnded(); expect(game.townsquare.isAdjacent(player.requireOutfit().uuid)).toBe(true);
    });
    it('lets a targeted opposing dudes controller choose On the Lams optional destination', () => {
        const { make, game, opponent, enemy, action } = fixture(), lam = make('26053');
        const yes = spyOn(game, 'promptForYesNo').and.callFake((chooser: Player, properties: Parameters<Game['promptForYesNo']>[1]) => {
            properties.onYes?.(chooser);
        });
        spyOn(game, 'promptForLocation').and.callFake((chooser: Player, properties: Parameters<Game['promptForLocation']>[1]) => {
            properties.onSelect?.(chooser, opponent.requireOutfit());
        });
        action(lam, enemy); expect(yes.calls.mostRecent().args[0]).toBe(opponent); expect(enemy.bounty).toBe(1); expect(enemy.gamelocation).toBe(opponent.requireOutfit().uuid);
    });
    it('unboots at most one covered dude with lower grit after sending them home booted', () => {
        const { make, player, dude, enemy, select, action, shootout } = fixture(); const fight = shootout(); const cover = make('26055'), sent = requireDude(make('26004'));
        fight.leaderPosse.addToPosse(sent);
        const before = Number(dude.getGrit({})); spyOn(sent, 'getGrit').and.returnValue(before - 1); const selection = select([sent]);
        const prompts: Parameters<Game['promptForSelect']>[1][] = [];
        selection.and.callFake((chooser: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
            prompts.push(properties); properties.onSelect?.(chooser, prompts.length === 1 ? [sent] : sent);
        });
        action(cover, dude); expect(dude.booted).toBe(true); expect(sent.gamelocation).toBe(player.requireOutfit().uuid); expect(sent.booted).toBe(false); expect(enemy.booted).toBe(false);
    });
    it('does not create a Vengeful Pack token after the shootout round ends', () => {
        const { make, game, player, cast, shootout } = fixture(); shootout(); const pack = make('26049'), place = spyOn(player, 'placeToken').and.stub(); cast(pack);
        game.emit('onShootoutRoundFinished', {}); game.emit('onCardDiscarded', new Event('onCardDiscarded', { card: pack, isCasualty: true }).withPayload()); expect(place).not.toHaveBeenCalled();
    });

    it('pays the full cost of an Unexpected Ally before granting its hand-rank bonus', () => {
        const { make, game, player, opponent, add, shootout, action } = fixture(); shootout(); cheatin(player, false); cheatin(opponent, true);
        const ally = add(new DudeCard(player, { type_code: 'dude', title: 'Recovered ally', cost: 2, gang_code: 'neutral' })); ally.location = 'discard pile'; player.cardsInPlay = player.cardsInPlay.filter(card => card !== ally); player.discardPile.push(ally);
        spyOn(game, 'promptForYesNo').and.callFake((chooser: Player, properties: Parameters<Game['promptForYesNo']>[1]) => {
            properties.onYes?.(chooser);
        });
        const before = player.ghostrock; action(make('26056'), ally); expect(ally.location).toBe('play area'); expect(ally.isParticipating()).toBe(true); expect(player.ghostrock).toBe(before - 2); expect(player.rankModifier).toBe(2);
    });
    it('counts Negentropic Pylons control point only while its bearer is at an opposing home', () => {
        const { make, game, dude, opponent, player, attach, refresh } = fixture(), pylon = attach(make('26042'), dude), base = player.getTotalControl();
        dude.gamelocation = opponent.requireOutfit().uuid; refresh(); expect(pylon.control).toBe(1); expect(player.getTotalControl()).toBe(base + 1);
        dude.gamelocation = 'townsquare'; refresh(); expect(pylon.control).toBe(0); expect(game.shootout).toBeNull();
    });
    it('requires Stand Together to unboot as many eligible dudes as its targets influence permits', () => {
        const { make, game, dude, player, add, shootout, action } = fixture(); shootout(); dude.influence = 3;
        const remote = add(new DudeCard(player, { type_code: 'dude' })); remote.booted = true;
        const select = spyOn(game, 'promptForSelect').and.stub(); action(make('26060'), dude);
        expect(select.calls.mostRecent().args[1].mode).toBe('exactly'); expect(select.calls.mostRecent().args[1].numCards).toBe(1);
    });
    it('uses the aced dudes former controller for Rafis opposing-posse reaction', () => {
        const { make, player, opponent, add, shootout } = fixture(), fight = shootout(), rafi = requireDude(make('26017')); fight.leaderPosse.addToPosse(rafi);
        const formerEnemy = add(new DudeCard(player, { type_code: 'dude' })); formerEnemy.controller = opponent; const snapshot = formerEnemy.createSnapshot(); formerEnemy.controller = player; formerEnemy.location = 'dead pile';
        const event = new Event('onCardAced', { card: formerEnemy, originalLocation: 'play area', canPrevent: true, fromPosse: true, cardStateWhenAced: snapshot }).withPayload();
        expect(rafi.abilities.reactions[0].isTriggeredByEvent(event)).toBe(true);
    });
    it('does not pay the Horse callout cost with a Horse attached to an opposing dude', () => {
        const { make, player, add, enemy } = fixture(), card = make('26054'), horse = add(new GoodsCard(player, { type_code: 'goods', keywords: 'Horse', rank: 12 })); horse.parent = enemy;
        const ability = card.abilities.actions[0]; expect(ability.canPayCosts(ability.createContext(player))).toBe(false);
    });
    it('preserves the original casualty discard when Babcocks return to hand is prohibited', () => {
        const { make, game, dude, react } = fixture(), office = make('26032'), original = jasmine.createSpy('original discard');
        spyOn(dude, 'allowGameAction').and.callFake((action: string) => action !== 'returnToHand');
        const event = new Event('onCardDiscarded', { card: dude, originalLocation: 'play area', originalGameLocation: dude.gamelocation, isCasualty: true }, original).withPayload();
        react(office, event); game.queueSimpleStep(() => {
            event.executeHandler();
        }); game.continue(); expect(original).toHaveBeenCalled();
    });
});
