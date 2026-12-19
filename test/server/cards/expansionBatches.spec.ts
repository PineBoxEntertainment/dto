import AmazingGrace = require('../../../server/game/cards/10-BMR/AmazingGrace.js');
import AnyPortInAStorm = require('../../../server/game/cards/17-DofB/AnyPortInAStorm.js');
import DebtOfBlood = require('../../../server/game/cards/17-DofB/DebtOfBlood.js');
import DispatchOffice = require('../../../server/game/cards/17-DofB/DispatchOffice.js');
import LiveryStables = require('../../../server/game/cards/17-DofB/LiveryStables.js');
import OneEyedJacksAreWild = require('../../../server/game/cards/17-DofB/OneEyedJacksAreWild.js');
import CoinneachKenCarn = require('../../../server/game/cards/17-DofB/CoinneachKenCarn.js');
import AgentMoquin = require('../../../server/game/cards/17-DofB/AgentMoquin.js');
import HandResult = require('../../../server/game/handresult.js');
import LayOnHands2 = require('../../../server/game/cards/16-DT2/LayOnHands2.js');
import SpellBeforeReaction = require('../../../server/game/spellbeforereaction.js');
import Shortcut = require('../../../server/game/cards/16-DT2/Shortcut.js');
import ThirstForBlood = require('../../../server/game/cards/16-DT2/ThirstForBlood.js');
import SeeThroughSpectacles = require('../../../server/game/cards/16-DT2/SeeThroughSpectacles.js');
import SeamusOToole = require('../../../server/game/cards/16-DT2/SeamusOToole.js');
import MarielLewis2 = require('../../../server/game/cards/16-DT2/MarielLewis2.js');
import EBFarnum = require('../../../server/game/cards/16-DT2/EBFarnum.js');
import Factions = require('../../../server/game/Constants/Factions.js');
import FallenStar = require('../../../server/game/cards/15-W2D/FallenStar.js');
import MantisPinch = require('../../../server/game/cards/15-W2D/MantisPinch.js');
import HuangLi = require('../../../server/game/cards/15-W2D/HuangLi.js');
import YasminTian = require('../../../server/game/cards/15-W2D/YasminTian.js');
import RosaleenByrne = require('../../../server/game/cards/15-W2D/RosaleenByrne.js');
import DrJTGoodenough = require('../../../server/game/cards/15-W2D/DrJTGoodenough.js');
import AbilityChoiceSelection = require('../../../server/game/AbilityChoiceSelection.js');
import ResolvedTargets = require('../../../server/game/gamesteps/ResolvedTargets.js');
import type { EngineCardTarget, EngineTargets } from '../../../server/game/types/core.js';
import BlueLightnin = require('../../../server/game/cards/14-HCWM/BlueLightnin.js');
import DrDelphiWallis = require('../../../server/game/cards/14-HCWM/DrDelphiWallis.js');
import FrontierFeud = require('../../../server/game/cards/14-HCWM/FrontierFeud.js');
import Scratch = require('../../../server/game/cards/14-HCWM/Scratch.js');
import VirgilEarp = require('../../../server/game/cards/14-HCWM/VirgilEarp.js');
import AdelaideRose = require('../../../server/game/cards/13-O4B/AdelaideRose.js');
import DocHolliday = require('../../../server/game/cards/13-O4B/DocHolliday.js');
import FleetFooted = require('../../../server/game/cards/13-O4B/FleetFooted.js');
import LorenaCorbett = require('../../../server/game/cards/13-O4B/LorenaCorbett.js');
import OfficeOfAncestralAffairs = require('../../../server/game/cards/13-O4B/OfficeOfAncestralAffairs.js');
import SgtElijahClay = require('../../../server/game/cards/13-O4B/SgtElijahClay.js');
import WyattEarp = require('../../../server/game/cards/13-O4B/WyattEarp.js');
import SpellCard = require('../../../server/game/spellcard.js');
import AnalyticalCognisizer = require('../../../server/game/cards/12-2T2D/AnalyticalCognisizer.js');
import CurseOfFailure = require('../../../server/game/cards/12-2T2D/CurseOfFailure.js');
import JobAction = require('../../../server/game/jobaction.js');
import Geronimo = require('../../../server/game/cards/12-2T2D/Geronimo.js');
import Skinwalker = require('../../../server/game/cards/12-2T2D/Skinwalker.js');
import TontonMacoute = require('../../../server/game/cards/12-2T2D/TontonMacoute.js');
import YingSsiChiehTang = require('../../../server/game/cards/12-2T2D/YingSsiChiehTang.js');
import Censure = require('../../../server/game/cards/11-TCaR/Censure.js');
import DecimatorArray = require('../../../server/game/cards/11-TCaR/DecimatorArray.js');
import HellstrommePlant9 = require('../../../server/game/cards/11-TCaR/HellstrommePlant9.js');
import WangMenWu = require('../../../server/game/cards/11-TCaR/WangMenWu.js');
import ShanFanShowdown = require('../../../server/game/cards/11-TCaR/ShanFanShowdown.js');
import Raven = require('../../../server/game/cards/11-TCaR/Raven.js');
import SheriffEliWaters = require('../../../server/game/cards/11-TCaR/SheriffEliWaters.js');
import ZebWhateleyDupont = require('../../../server/game/cards/11-TCaR/ZebWhateleyDupont.js');
import FullMoonBrotherhood = require('../../../server/game/cards/10-BMR/FullMoonBrotherhood.js');
import OnwardChristianSoldiers = require('../../../server/game/cards/08-GT/OnwardChristianSoldiers.js');
import CominUpRoses = require('../../../server/game/cards/09.1-TCR/CominUpRoses.js');
import AntoinePeterson = require('../../../server/game/cards/09.2-AGE/AntoinePeterson.js');
import SiegeOfTheOrphanage = require('../../../server/game/cards/09.2-AGE/SiegeOfTheOrphanage.js');
import WaltersCreekDistillery = require('../../../server/game/cards/08-GT/WaltersCreekDistillery.js');
import OlHoward = require('../../../server/game/cards/08-GT/OlHoward.js');
import MorganStables = require('../../../server/game/cards/07.1-DDeeds/MorganStables.js');
import LukeTheErrandBoy = require('../../../server/game/cards/07.3-BadM/LukeTheErrandBoy.js');
import VasilisTheBoar = require('../../../server/game/cards/07.3-BadM/VasilisTheBoar.js');
import AbilityDsl = require('../../../server/game/abilitydsl.js');
import EmreTheTurkishBear = require('../../../server/game/cards/06-TLS/EmreTheTurkishBear.js');
import TummyTwister = require('../../../server/game/cards/06-TLS/TummyTwister.js');
import GoodsCard = require('../../../server/game/goodscard.js');
import DeedCard = require('../../../server/game/deedcard.js');
import SimultaneousEvents = require('../../../server/game/SimultaneousEvents.js');
import Nunchucks = require('../../../server/game/cards/05-IOUF/Nunchucks.js');
import SpiritTrail = require('../../../server/game/cards/05-IOUF/SpiritTrail.js');
import Event = require('../../../server/game/event.js');
import type { ScriptContext } from '../../../server/game/types/cardScripts.js';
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

function fixture(twoPlayers = false) {
    const game = new Game({id: 'expansion-cards', name: 'Expansion cards', owner: {username: 'Alice'}, players: {
        Alice: {id: 'alice', user: {username: 'Alice', settings: {}}},
        ...(twoPlayers ? {Bob: {id: 'bob', user: {username: 'Bob', settings: {}}}} : {})
    }});
    const [player] = game.getPlayers(); player.deck = {outfit: {title: 'Home', wealth: 5, production: 1}}; player.initialise();
    const dude = new DudeCard(player, {type_code: 'dude', title: 'Target', bullets: 2, rank: 4, influence: 1});
    dude.location = 'play area'; dude.gamelocation = player.requireOutfit().uuid;
    player.cardsInPlay.push(dude); game.allCards = [player.requireOutfit(), dude];
    return {game, player, dude};
}

function shootoutFixture() {
    const state = fixture(true), {game, player: _player, dude} = state, opponent = game.getPlayers()[1];
    opponent.deck = {outfit: {title: 'Other home', wealth: 5}}; opponent.initialise();
    const opposingDude = new DudeCard(opponent, {type_code: 'dude', bullets: 3, rank: 4, influence: 1});
    opposingDude.location = 'play area'; opposingDude.gamelocation = dude.gamelocation;
    opponent.cardsInPlay.push(opposingDude); game.allCards.push(opposingDude);
    const shootout = new Shootout(game, 'high noon', dude, opposingDude, {isSimulation: true}); game.shootout = shootout;
    shootout.leaderPosse.addToPosse(dude); shootout.opposingPosse?.addToPosse(opposingDude);
    return {...state, opponent, opposingDude, shootout};
}

describe('Converted expansion card continuations', () => {
    it('Blood redirects Any Ports sent-home event and attaches posse removal', () => {
        const {game, player, dude} = shootoutFixture(), card = new AnyPortInAStorm(player, {type_code: 'action'}), destination = new DeedCard(player, {type_code: 'deed'});
        destination.location = 'play area'; player.ghostrock = 0;
        const move = spyOn(player, 'moveDude').and.stub(), original = jasmine.createSpy('original handler');
        spyOn(game, 'promptForLocation').and.callFake((promptPlayer: Player, properties: Parameters<Game['promptForLocation']>[1]) => {
            properties.onSelect?.(promptPlayer, destination);
        });
        const options = {reason: 'fleeing', context: {player}}, event = new Event('onDudeSentHome', {card: dude, options}, original).withPayload(), reaction = card.abilities.reactions[0];
        reaction.executeHandler(reaction.createContext(event)[0]); game.continue(); event.executeHandler(); game.continue();
        expect(move).toHaveBeenCalledWith(dude, destination.uuid, options); expect(original).not.toHaveBeenCalled(); expect(event.attachedEvents.some(event => event.name === 'onDudeLeftPosse')).toBe(true);
    });
    it('Blood keeps distinct ace and discard round trackers and clears them together', () => {
        const {game, player, dude} = shootoutFixture(), card = new DebtOfBlood(player, {type_code: 'action'}), shootoutAction = card.abilities.actions[0], noonAction = card.abilities.actions[1];
        expect(shootoutAction.ifCondition?.(shootoutAction.createContext(player))).toBe(false); expect(noonAction.ifCondition?.(noonAction.createContext(player))).toBe(false);
        game.emit('onCardDiscarded', new Event('onCardDiscarded', {card: dude, isCasualty: true}).withPayload());
        expect(shootoutAction.ifCondition?.(shootoutAction.createContext(player))).toBe(true); expect(noonAction.ifCondition?.(noonAction.createContext(player))).toBe(false);
        game.emit('onCardAced', new Event('onCardAced', {card: dude, isCasualty: true}).withPayload()); expect(noonAction.ifCondition?.(noonAction.createContext(player))).toBe(true);
        game.emit('onRoundEnded', new Event('onRoundEnded', {}).withPayload()); expect(shootoutAction.ifCondition?.(shootoutAction.createContext(player))).toBe(false); expect(noonAction.ifCondition?.(noonAction.createContext(player))).toBe(false);
    });
    it('Blood preserves Dispatch Offices deferred bounty choices', () => {
        for(const choice of ['raise', 'lower'] as const) {
            const {game, player, dude} = fixture(); dude.increaseBounty(2);
            const card = new DispatchOffice(player, {type_code: 'deed'}), reaction = card.abilities.reactions[0]; spyOn(game, 'promptWithMenu').and.stub();
            const event = new Event('onCardBountyAdded', {card: dude, bounty: 1, maxAmount: 99, reason: 'b&e'}).withPayload();
            reaction.executeHandler(reaction.createContext(event)[0]); game.continue(); card[choice](player); game.continue(); expect(dude.bounty).toBe(choice === 'raise' ? 3 : 1);
        }
    });
    it('Blood preserves both Livery Stables bullet choices and shootout expiry', () => {
        for(const choice of ['raise', 'lower'] as const) {
            const {game, player, dude} = shootoutFixture(), card = new LiveryStables(player, {type_code: 'deed'}), action = card.abilities.actions[0]; spyOn(game, 'promptWithMenu').and.stub();
            action.executeHandler(Object.assign(action.createContext(player), {target: dude})); game.continue(); card[choice](player); expect(dude.bullets).toBe(choice === 'raise' ? 3 : 1);
            game.effectEngine.onShootoutPhaseFinished(); expect(dude.bullets).toBe(2);
        }
    });
    it('Blood retains One-eyed Jacks card through both value and suit menus', () => {
        const {game, player} = fixture(), target = new DudeCard(player, {type_code: 'dude', rank: 4, suit: 'Clubs'}); target.location = 'draw hand'; player.drawHand = [target]; game.allCards.push(target);
        player.handResult = new HandResult(); player.handResult.handRank = {...player.handResult.handRank, cheatin: true};
        const card = new OneEyedJacksAreWild(player, {type_code: 'action'}), action = card.abilities.actions[0]; spyOn(game, 'promptForValue').and.stub(); spyOn(game, 'promptForSuit').and.stub(); spyOn(player, 'determineHandResult').and.stub();
        action.executeHandler(Object.assign(action.createContext(player), {target})); game.continue(); card.chooseValue(player, 11); card.chooseSuit(player, 'Hearts');
        expect(target.value).toBe(11); expect(target.suit).toBe('Hearts'); expect(player.getHandRank()?.cheatin).toBe(false);
        game.effectEngine.onShootoutRoundFinished(); expect(target.value).toBe(4); expect(target.suit).toBe('Clubs');
    });
    it('Blood retains Kens existing primary-faction counting for dual-faction dudes', () => {
        const {player} = fixture(), card = new CoinneachKenCarn(player, {type_code: 'dude'});
        player.cardsInPlay = [new DudeCard(player, {type_code: 'dude', gang_code: ['lawdogs', 'outlaws']}), new DudeCard(player, {type_code: 'dude', gang_code: ['lawdogs', '1stpeoples']}), new DudeCard(player, {type_code: 'dude', gang_code: 'neutral'})];
        expect(card.factionsCheck()).toBe(1);
    });
    it('Blood cancels the incoming free shootout action through Agent Moquin', () => {
        const {game, player, opponent} = shootoutFixture(), card = new AgentMoquin(player, {type_code: 'dude'}), incoming = new ThirstForBlood(opponent, {type_code: 'action', cost: 0});
        const ability = incoming.abilities.actions[0], reaction = card.abilities.reactions[0], cancel = spyOn(ability, 'cancel').and.callThrough();
        const event = new Event('onAbilityResolutionStarted', {ability, context: {player: opponent, source: incoming}}).withPayload();
        reaction.executeHandler(reaction.createContext(event)[0]); game.continue(); expect(cancel).toHaveBeenCalledWith(true); expect(ability.cancelled).toBe(true);
    });
    it('Weird West resumes the captured ace or discard handler when Lay on Hands cannot send home', () => {
        for(const name of ['onCardAced', 'onCardDiscarded']) {
            const {game, player, dude} = fixture(), victim = new DudeCard(player, {type_code: 'dude'}); victim.location = 'play area'; victim.gamelocation = 'townsquare'; game.allCards.push(victim);
            spyOn(victim, 'allowGameAction').and.returnValue(false);
            const card = new LayOnHands2(player, {type_code: 'spell'}); card.parent = dude; card.location = 'play area';
            const reaction = card.abilities.reactions[0]; if(!(reaction instanceof SpellBeforeReaction)) {
                throw new Error('Expected spell before reaction');
            }
            const original = jasmine.createSpy('original handler'), event = new Event(name, {card: victim}, original).withPayload();
            reaction.spell.onSuccess(reaction.createContext(event)[0]); game.continue(); event.executeHandler(); game.continue(); expect(original).toHaveBeenCalledTimes(1);
        }
    });
    it('Weird West moves Shortcuts named dude into the named Town Square destination', () => {
        const {game, player, dude} = fixture(), card = new Shortcut(player, {type_code: 'action'}), action = card.abilities.actions[0], context = action.createContext(player);
        Reflect.set(context.targets, 'dudeToMove', dude); Reflect.set(context.targets, 'destination', game.townsquare.locationCard);
        action.executeHandler(context); game.continue(); expect(dude.gamelocation).toBe('townsquare');
    });
    it('Weird West preserves all Thirst for Blood deferred choices and influence expiry', () => {
        for(const choice of ['makeStud', 'giveBullets', 'gainBoth']) {
            const {game, player, dude} = shootoutFixture(), card = new ThirstForBlood(player, {type_code: 'action'}), action = card.abilities.actions[0];
            spyOn(game, 'promptWithMenu').and.stub(); action.executeHandler(Object.assign(action.createContext(player), {target: dude})); game.continue(); card.applyTfBEffects(player, choice); game.continue();
            expect(dude.bullets).toBe(choice === 'makeStud' ? 2 : 4); expect(dude.isStud()).toBe(choice !== 'giveBullets'); expect(dude.bounty).toBe(choice === 'gainBoth' ? 1 : 0); expect(dude.influence).toBe(0);
            game.effectEngine.onPhaseEnded({phase: 'sundown'}); expect(dude.influence).toBe(1);
        }
    });
    it('Weird West retains Spectacles selected draw-hand card through the value menu', () => {
        const {game, player} = fixture(), dude = new DudeCard(player, {type_code: 'dude', rank: 4, suit: 'Hearts'}); dude.location = 'draw hand'; player.drawHand = [dude]; game.allCards.push(dude);
        const card = new SeeThroughSpectacles(player, {type_code: 'goods'}), action = card.abilities.actions[0]; spyOn(game, 'promptForValue').and.stub(); spyOn(player, 'determineHandResult').and.stub();
        action.executeHandler(Object.assign(action.createContext(player), {target: dude})); game.continue(); card.chooseValue(player, 9); expect(dude.value).toBe(9);
        game.effectEngine.onShootoutRoundFinished(); expect(dude.value).toBe(4);
    });
    it('Weird West sums Farnums booted shopping payments by influence', () => {
        const {game, player, dude} = fixture(), card = new EBFarnum(player, {type_code: 'dude'});
        spyOn(player, 'getFaction').and.returnValue(Factions.Entrepreneurs);
        const action = card.getPlayActions('shoppin')[0];
        spyOn(game, 'promptForSelect').and.callFake((promptPlayer: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
            properties.onSelect?.(promptPlayer, [dude]);
        });
        game.emit('onAbilityResolutionStarted', new Event('onAbilityResolutionStarted', {ability: action, context: {player, source: card}}).withPayload()); game.continue();
        expect(dude.booted).toBe(true); expect(Reflect.get(action, 'reduceAmount')).toBe(1);
    });
    it('Weird West honors Mariels dynamic follow-up action checks for each card', () => {
        const {game, player, dude: _dude, opposingDude} = shootoutFixture(), card = new MarielLewis2(player, {type_code: 'dude'});
        card.location = 'play area'; card.gamelocation = opposingDude.gamelocation; const action = card.abilities.actions.find(action => action.title === 'Mariel Lewis'); if(!action) {
            throw new Error('Expected Mariel action');
        }
        let checked = false;
        spyOn(game, 'promptForSelect').and.callFake((_player: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
            if(typeof properties.gameAction !== 'function') {
                throw new Error('Expected dynamic target action checks');
            }
            expect(properties.gameAction(opposingDude, undefined)).toEqual(['removeFromPosse', 'target']);
            opposingDude.gamelocation = 'townsquare'; expect(properties.gameAction(opposingDude, undefined)).toEqual(['removeFromPosse', 'moveDude', 'target']); checked = true;
        });
        action.executeHandler(action.createContext(player)); game.continue(); expect(checked).toBe(true);
    });
    it('Weird West passes the selected weapon ID after the player to Seamus menu handler', () => {
        const {game, player, dude} = shootoutFixture(), card = new SeamusOToole(player, {type_code: 'dude'});
        const weapons = ['First', 'Second'].map(title => new GoodsCard(player, {type_code: 'goods', title, bullets: 1, keywords: 'Gadget • Weapon'}));
        for(const weapon of weapons) {
            weapon.parent = dude; weapon.location = 'play area'; dude.attachments.push(weapon); game.allCards.push(weapon);
        }
        const action = card.abilities.actions.find(action => action.title === 'Shootout: Seamus O\'Toole'); if(!action) {
            throw new Error('Expected Seamus action');
        }
        const context = Object.assign(action.createContext(player), {target: dude}); context.pull = {pulledValue: 4, pulledSuit: 'Hearts', pulledCard: dude};
        spyOn(game, 'promptWithMenu').and.stub(); action.executeHandler(context); game.continue(); card.giveBullets(player, weapons[1].uuid);
        expect(weapons[0].bullets).toBe(1); expect(weapons[1].bullets).toBe(3);
    });
    it('Deadwood redirects Fallen Stars named selection and resumes the original handler', () => {
        const {game, player, dude, opponent} = shootoutFixture();
        const redirect = new DudeCard(player, {type_code: 'dude'}); redirect.location = 'play area'; game.allCards.push(redirect);
        const card = new FallenStar(player, {type_code: 'action'}), reaction = card.abilities.reactions[0]; card.location = 'hand';
        const selection = new AbilityChoiceSelection<EngineCardTarget, Player>({name: 'target', choosingPlayer: opponent, eligibleChoices: [dude, redirect], targetingType: 'choose'});
        selection.resolve(dude);
        const targets = new ResolvedTargets<EngineTargets, Player>(); targets.setSelections([selection]); targets.updateTargets();
        const original = jasmine.createSpy('original handler');
        const event = new Event('onTargetsChosen', {player: opponent, ability: {playTypePlayed: () => 'shootout'}, targets}, original).withPayload();
        const context = reaction.createContext(event)[0]; Reflect.set(context.targets, 'original', dude); Reflect.set(context.targets, 'redirect', redirect);
        expect(card.hasReactionFor(event, reaction.eventType)).toBe(true);
        reaction.executeHandler(context); game.continue(); event.executeHandler(); game.continue();
        expect(selection.value).toBe(redirect); expect(original).toHaveBeenCalled(); expect(redirect.booted).toBe(true);
    });
    it('Deadwood redirects Fallen Stars follow-up prompt in place and calls onSelect', () => {
        const {game, player, dude, opponent} = shootoutFixture();
        const redirect = new DudeCard(player, {type_code: 'dude'}); redirect.location = 'play area'; game.allCards.push(redirect);
        const card = new FallenStar(player, {type_code: 'action'}), reaction = card.abilities.reactions[0], onSelect = jasmine.createSpy('onSelect'); card.location = 'hand';
        const cards = [dude], event = new Event('onTargetsChosen', {player: opponent, ability: {playTypePlayed: () => 'shootout'}, cards, properties: {onSelect}}).withPayload();
        const context = reaction.createContext(event)[0]; Reflect.set(context.targets, 'original', dude); Reflect.set(context.targets, 'redirect', redirect);
        expect(card.hasReactionFor(event, reaction.eventType)).toBe(true);
        reaction.executeHandler(context); game.continue(); event.executeHandler(); game.continue();
        expect(event.cards).toBe(cards); expect(cards).toEqual([redirect]); expect(onSelect).toHaveBeenCalledWith(player, cards); expect(redirect.booted).toBe(true);
    });
    it('Deadwood keeps Mantis Pinchs deferred printed-ability choice and expiry', () => {
        const {game, player, dude} = fixture();
        dude.action({title: 'First', playType: 'noon', handler: () => true}); dude.action({title: 'Second', playType: 'noon', handler: () => true});
        const first = dude.abilities.actions.find(action => action.title === 'First'), second = dude.abilities.actions.find(action => action.title === 'Second');
        if(!first || !second) {
            throw new Error('Expected printed actions');
        }
        const card = new MantisPinch(player, {type_code: 'action'}), action = card.abilities.actions[0]; spyOn(game, 'promptWithMenu').and.stub();
        card.mantisBlank(Object.assign(action.createContext(player), {target: dude})); card.blankAbility(player, 'Second');
        expect(first.cannotBeUsed).toBe(false); expect(second.cannotBeUsed).toBe(true);
        game.effectEngine.onRoundEnded(); expect(second.cannotBeUsed).toBe(false);
    });
    it('Deadwood checks Goodenoughs weapon codes without replacing the selected collection', () => {
        const {player} = fixture(), card = new DrJTGoodenough(player, {type_code: 'dude'});
        const selected = new GoodsCard(player, {type_code: 'goods', code: 'same'}), duplicate = new GoodsCard(player, {type_code: 'goods', code: 'same'}), other = new GoodsCard(player, {type_code: 'goods', code: 'other'});
        const reaction = card.abilities.reactions[0], context = reaction.createContext(new Event('onCardEntersPlay', {card}).withPayload())[0]; context.selectedCards = [selected];
        expect(card.isNotAlreadySelected(duplicate, context)).toBe(false); expect(card.isNotAlreadySelected(other, context)).toBe(true); expect(context.selectedCards[0]).toBe(selected);
    });
    for(const [name, Card, count] of [['Huang Li', HuangLi, 1], ['Rosaleen Byrne', RosaleenByrne, 2], ['Yasmin Tian', YasminTian, 1]] as const) {
        it(`Deadwood logs ${name}s discarded cards from the single redraw collection`, () => {
            const {game, player, dude} = fixture(), card = new Card(player, {type_code: 'dude'}), log = spyOn(game, 'addMessage').and.stub(), discarded = [dude];
            spyOn(player, 'redrawFromHand').and.callFake((amount: number, callback: Parameters<Player['redrawFromHand']>[1]) => {
                expect(amount).toBe(count); callback?.(discarded);
            });
            if(card instanceof HuangLi) {
                const action = card.abilities.actions.find(action => action.title === 'Shootout: Huang Li'); if(!action) {
                    throw new Error('Expected Huang Li action');
                }
                const context = action.createContext(player); context.costs.boot = dude; action.executeHandler(context);
            } else {
                const reaction = card.abilities.reactions[0]; reaction.executeHandler(reaction.createContext(new Event('onCardEntersPlay', {card}).withPayload())[0]);
            }
            expect(() => game.continue()).not.toThrow();
            expect(log).toHaveBeenCalledWith(count === 2 ? '{0} uses {1} to discard {2} and draw 2 cards' : '{0} uses {1} to discard {2} and draw a card', player, card, card instanceof YasminTian ? dude : discarded);
        });
    }
    it('Hell preserves both Blue Lightnin choices and their shootout expiry', () => {
        for(const choice of ['bulletBonus', 'hucksterBonus']) {
            const {game, player, shootout} = shootoutFixture(); const card = new BlueLightnin(player, {type_code: 'goods'});
            const caster = new DudeCard(player, {type_code: 'dude', bullets: 2, rank: 4, influence: 1, keywords: 'Huckster 1'});
            caster.location = card.location = 'play area'; caster.gamelocation = player.requireOutfit().uuid; card.parent = caster;
            player.cardsInPlay.push(caster); game.allCards.push(caster, card); shootout.leaderPosse.addToPosse(caster);
            const action = card.abilities.actions[0]; spyOn(game, 'promptWithMenu').and.stub();
            action.executeHandler(action.createContext(player)); game.continue(); card.giveBonus(player, choice);
            expect(caster.bullets).toBe(choice === 'bulletBonus' ? 3 : 2); expect(caster.getSkillRating('huckster')).toBe(choice === 'hucksterBonus' ? 2 : 1);
            game.effectEngine.onShootoutPhaseFinished(); expect(caster.bullets).toBe(2); expect(caster.getSkillRating('huckster')).toBe(1);
        }
    });
    it('Hell preserves Dr Wallis selected printed reaction through her deferred blanking menu', () => {
        const {game, player, opposingDude} = shootoutFixture(); const card = new DrDelphiWallis(player, {type_code: 'dude'});
        opposingDude.action({title: 'First ability', handler: () => true}); opposingDude.reaction({title: 'Second ability', when: {onRoundEnded: () => true}, handler: () => true});
        const action = card.abilities.actions.find(action => action.title === 'Dr. Delphi Wallis'); if(!action) {
            throw new Error('Expected Wallis action');
        }
        spyOn(player, 'pullForSkill').and.callFake((difficulty: number | null | undefined, skill: string, properties: Parameters<Player['pullForSkill']>[2], context: ScriptContext) => {
            properties.successHandler?.(context);
        });
        spyOn(game, 'promptWithMenu').and.stub(); action.executeHandler(Object.assign(action.createContext(player), {target: opposingDude})); game.continue();
        card.blankAbility(player, 'Second ability'); expect(opposingDude.abilities.reactions[0].cannotBeUsed).toBe(true);
        expect(opposingDude.abilities.actions.find(action => action.title === 'First ability')?.cannotBeUsed).toBe(false);
        game.effectEngine.onRoundEnded(); expect(opposingDude.abilities.reactions[0].cannotBeUsed).toBe(false);
    });
    it('Hell preserves Frontier Feuds selected dude through the opponents control-point choice', () => {
        const {game, player, dude} = shootoutFixture(); game.shootout = null;
        const card = new FrontierFeud(player, {type_code: 'action'}), action = card.abilities.actions[0]; spyOn(game, 'promptWithMenu').and.stub();
        action.executeHandler(Object.assign(action.createContext(player), {target: dude})); game.continue(); card.giveCP();
        expect(dude.gamelocation).toBe(game.townsquare.uuid); expect(dude.booted).toBe(true); expect(dude.control).toBe(1);
    });
    it('Hell preserves Virgils chosen bounty amount through his rank-change decision', () => {
        const {game, player, opponent, opposingDude} = shootoutFixture(); const card = new VirgilEarp(player, {type_code: 'dude'});
        opposingDude.increaseBounty(4, 99); spyOn(player, 'isCheatin').and.returnValue(false); spyOn(opponent, 'getTotalRank').and.returnValue(5);
        spyOn(game, 'promptForSelect').and.callFake((selectedPlayer: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
            properties.onSelect?.(selectedPlayer, opposingDude);
        });
        spyOn(game, 'promptWithMenu').and.stub(); const removalChoice = spyOn(game, 'promptForYesNo').and.stub();
        const action = card.abilities.actions.find(action => action.title === 'Cheatin\' Resolution: Virgil Earp'); if(!action) {
            throw new Error('Expected Virgil action');
        }
        const before = opponent.rankModifier; action.executeHandler(action.createContext(player)); game.continue(); card.chooseBounty(player, '3');
        expect(opponent.rankModifier).toBe(before - 3); expect(opposingDude.bounty).toBe(4); expect(removalChoice).toHaveBeenCalled();
    });
    it('logs Scratchs discarded card collection from its redraw callback', () => {
        const {game, player, dude} = fixture(); const card = new Scratch(player, {type_code: 'goods'}); card.location = 'discard pile';
        spyOn(player, 'redrawFromHand').and.callFake((amount: number, callback: Parameters<Player['redrawFromHand']>[1]) => callback?.([dude]));
        const log = spyOn(game, 'addMessage').and.stub(), reaction = card.abilities.reactions[0];
        const event = new Event('onCardDiscarded', {player, card, originalLocation: 'play area'}).withPayload();
        reaction.executeHandler(reaction.createContext(event)[0]); game.continue();
        expect(log).toHaveBeenCalledWith('{0} discards {1} and draws a card thanks to {2}', player, [dude], card);
    });
    it('Blood preserves Adelaide Roses experimental goods payment and secondary bullet choice', () => {
        const {game, player, dude, opposingDude} = shootoutFixture(); const card = new AdelaideRose(player, {type_code: 'dude'});
        const gadget = new GoodsCard(player, {type_code: 'goods', keywords: 'Gadget • Experimental'}); gadget.location = 'play area'; gadget.parent = card;
        const action = card.abilities.actions.find(action => action.title === 'Shootout: Adelaide Rose');
        if(!action) {
            throw new Error('Expected Adelaide action');
        }
        spyOn(action, 'selectAnotherTarget').and.callFake((selectedPlayer: Player, context: ScriptContext, properties: Parameters<SpellAction['selectAnotherTarget']>[2]) => {
            properties.onSelect?.(selectedPlayer, dude);
        });
        const context = Object.assign(action.createContext(player), {target: opposingDude}); context.costs.boot = gadget;
        action.executeHandler(context); game.continue(); expect(opposingDude.bullets).toBe(2); expect(dude.bullets).toBe(3);
    });
    it('Blood preserves Doc Hollidays named targets through its deferred skill choice and expiry', () => {
        const {game, player, dude, shootout} = shootoutFixture(); const card = new DocHolliday(player, {type_code: 'legend'});
        const caster = new DudeCard(player, {type_code: 'dude', keywords: 'Huckster 2 • Blessed 1'}); caster.location = 'play area'; caster.gamelocation = dude.gamelocation;
        player.cardsInPlay.push(caster); game.allCards.push(caster); shootout.leaderPosse.addToPosse(caster);
        const action = card.abilities.actions[0], context = action.createContext(player); Reflect.set(context.targets, 'spellcaster', caster); Reflect.set(context.targets, 'receiver', dude);
        const menu = spyOn(game, 'promptWithMenu').and.stub(); action.executeHandler(context); game.continue();
        expect(menu).toHaveBeenCalled(); card.performDocMagic(player, 'blessed'); expect(dude.bullets).toBe(3);
        game.effectEngine.onShootoutPhaseFinished(); expect(dude.bullets).toBe(2);
    });
    it('Blood preserves Fleet Footeds two named targets and both bullet effects', () => {
        const {game, player, dude, opposingDude} = shootoutFixture(); const card = new FleetFooted(player, {type_code: 'action'}), action = card.abilities.actions[1];
        const context = action.createContext(player); Reflect.set(context.targets, 'yourDude', dude); Reflect.set(context.targets, 'oppDude', opposingDude);
        action.executeHandler(context); game.continue(); expect(dude.bullets).toBe(3); expect(opposingDude.bullets).toBe(2);
        game.effectEngine.onShootoutPhaseFinished(); expect(dude.bullets).toBe(2); expect(opposingDude.bullets).toBe(3);
    });
    it('Blood preserves Lorenas grit minimum only for her controllers incoming card abilities', () => {
        const {game, player, opponent, opposingDude} = shootoutFixture(); const card = new LorenaCorbett(player, {type_code: 'dude'});
        const action = card.abilities.actions.find(action => action.title === 'Lorena Corbett'); if(!action) {
            throw new Error('Expected Lorena action');
        }
        const originalGrit = opposingDude.getGrit({player});
        action.executeHandler(Object.assign(action.createContext(player), {target: opposingDude})); game.continue();
        expect(opposingDude.getGrit({player, ability: action})).toBe(11);
        expect(opposingDude.getGrit({player})).toBe(originalGrit); expect(opposingDude.getGrit({player: opponent, ability: action})).toBe(originalGrit);
    });
    it('plants the Office Totem directly on the opposing mark only when the job is unopposed', () => {
        for(const unopposed of [false, true]) {
            const {game, player, dude} = fixture(true);
            const opponent = game.getPlayers()[1];
            opponent.deck = {outfit: {title: 'Other home', wealth: 5}};
            opponent.initialise();

            const office = new OfficeOfAncestralAffairs(player, {type_code: 'outfit'});
            const mark = new DeedCard(opponent, {type_code: 'deed', control: 1});
            mark.location = 'play area';
            opponent.cardsInPlay.push(mark);

            const totem = new SpellCard(player, {type_code: 'spell', keywords: 'Spirit • Totem', cost: 0});
            totem.location = 'discard pile';
            player.discardPile.push(totem);
            const deckCard = new GoodsCard(player, {type_code: 'goods'});
            deckCard.location = 'draw deck';
            player.drawDeck = [deckCard];
            game.allCards.push(mark, totem, deckCard);

            const search = spyOn(game, 'promptForSelect').and.callFake((selectedPlayer: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
                properties.onSelect?.(selectedPlayer, totem);
            });
            const chooseLocation = spyOn(game, 'promptForLocation').and.stub();
            const action = office.abilities.actions[0];
            if(!(action instanceof JobAction)) {
                throw new Error('Expected Office job');
            }

            expect(player.canAttach(totem, mark, 'ability')).toBe(false);
            action.onSuccess({mark, leader: dude, jobUnopposed: unopposed}, action.createContext(player));
            game.continue();

            expect(mark.control).toBe(2);
            expect(search.calls.count()).toBe(unopposed ? 1 : 0);
            expect(chooseLocation).not.toHaveBeenCalled();
            if(unopposed) {
                expect(totem.parent).toBe(mark);
                expect(mark.attachments).toContain(totem);
                expect(totem.location).toBe('play area');
                expect(player.discardPile).not.toContain(totem);
            } else {
                expect(totem.location).toBe('discard pile');
                expect(mark.attachments).not.toContain(totem);
            }
        }
    });
    it('handles Out for Blood posse queries without an opposing player', () => {
        const {game, player, dude} = fixture(); game.shootout = new Shootout(game, 'high noon', dude, game.townsquare.locationCard, {isJob: true});
        expect(new SgtElijahClay(player, {type_code: 'dude'}).oppPosseCondition()).toBe(false);
        expect(new WyattEarp(player, {type_code: 'dude'}).oppShooterCondition()).toBe(false);
    });
    it('Tough preserves Curse of Failures attachment and framework discard eligibility', () => {
        const {game, player, dude, opposingDude} = shootoutFixture(); const card = new CurseOfFailure(player, {type_code: 'action', keywords: 'Condition'});
        card.location = 'being played'; game.allCards.push(card);
        const action = card.abilities.actions[0]; if(!(action instanceof JobAction)) {
            throw new Error('Expected Curse job');
        }
        const context = action.createContext(player); action.onSuccess({mark: opposingDude, leader: dude}, context); game.continue();
        expect(card.parent).toBe(opposingDude); expect(opposingDude.attachments).toContain(card);
        expect(card.allowGameAction('discard', {player})).toBe(true);
        expect(card.allowGameAction('discard', {player, ability: action})).toBe(false);
        game.emit('onCardAbilityResolved', new Event('onCardAbilityResolved', {ability: action, context}).withPayload());
        expect(card.actionPlacementLocation).toBe('discard pile'); expect(card.parent).toBe(opposingDude);
    });
    it('Tough preserves Analytical Cognisizers exclusion of the pulling gadget from its discard cost', () => {
        const {game, player, dude} = fixture(); const card = new AnalyticalCognisizer(player, {type_code: 'goods'});
        const gadget = new GoodsCard(player, {type_code: 'goods', keywords: 'Gadget'}), other = new GoodsCard(player, {type_code: 'goods'});
        card.location = 'play area'; card.parent = dude; gadget.location = 'hand'; other.location = 'draw deck';
        player.hand.push(gadget); game.allCards.push(card, gadget, other);
        const event = new Event('onCardPulled', {card: gadget, value: 4, suit: 'Spades', props: {player, pullingDude: dude, source: gadget}}).withPayload();
        const reaction = card.abilities.reactions[1], context = reaction.createContext(event)[0];
        expect(reaction.cost[1].canPay(context)).toBe(false);
        other.location = 'hand'; player.hand.push(other); expect(reaction.cost[1].canPay(context)).toBe(true);
    });
    it('awards Geronimos player ghost rock when there is no optional attachment target', () => {
        const {game, player} = fixture(); const card = new Geronimo(player, {type_code: 'dude'});
        card.location = 'play area'; card.gamelocation = 'townsquare';
        const action = card.abilities.actions.find(action => action.title === 'Noon: Geronimo');
        if(!action) {
            throw new Error('Expected Geronimo action');
        }
        const before = player.ghostrock; action.executeHandler(action.createContext(player)); game.continue();
        expect(player.ghostrock).toBe(before + 1);
    });
    it('honors Skinwalkers card-effect boot restriction through its deferred attachment choice', () => {
        const {game, player, opponent, opposingDude} = shootoutFixture();
        const card = new Skinwalker(player, {type_code: 'dude'}), attachment = new GoodsCard(opponent, {type_code: 'goods'});
        card.location = attachment.location = 'play area'; attachment.parent = opposingDude; opposingDude.attachments.push(attachment);
        game.allCards.push(card, attachment);
        const action = card.abilities.actions.find(action => action.title === 'Skinwalker');
        if(!action) {
            throw new Error('Expected Skinwalker action');
        }
        card.applyAbilityEffect(action, ability => ({match: attachment, effect: ability.effects.cannotBeBooted('opponent', context => context.source === card)}));
        spyOn(game, 'promptWithMenu').and.stub();
        spyOn(action, 'selectAnotherTarget').and.callFake((selectedPlayer: Player, context: ScriptContext, properties: Parameters<SpellAction['selectAnotherTarget']>[2]) => {
            properties.onSelect?.(selectedPlayer, attachment);
        });
        action.executeHandler(action.createContext(player)); game.continue(); card.bootAttachment(player); game.continue();
        expect(attachment.booted).toBe(false);
    });
    it('Tough preserves Tonton Macoutes selected dude across its bullet menu and expiry', () => {
        const {game, player, opposingDude} = shootoutFixture(); const card = new TontonMacoute(player, {type_code: 'dude'});
        const weapon = new GoodsCard(opposingDude.owner, {type_code: 'goods', keywords: 'Weapon'});
        weapon.location = 'play area'; weapon.parent = opposingDude; opposingDude.attachments.push(weapon); game.allCards.push(weapon);
        const action = card.abilities.actions.find(action => action.title === 'Shootout: Tonton Macoute');
        if(!action) {
            throw new Error('Expected Tonton action');
        }
        const before = opposingDude.bullets; spyOn(game, 'promptWithMenu').and.stub();
        action.executeHandler(Object.assign(action.createContext(player), {target: opposingDude})); game.continue(); card.reduceBullets(player);
        expect(opposingDude.bullets).toBe(Number(before) - 2); game.effectEngine.onShootoutPhaseFinished(); expect(opposingDude.bullets).toBe(before);
    });
    it('Tough preserves Yings draw-hand selection using the resolved draw event', () => {
        const {game, player} = fixture(); const card = new YingSsiChiehTang(player, {type_code: 'dude'});
        const drawn = new GoodsCard(player, {type_code: 'goods'}), discard = new GoodsCard(player, {type_code: 'goods'});
        drawn.location = 'draw deck'; discard.location = 'draw hand'; player.drawDeck = [drawn]; player.drawHand = [discard]; game.allCards.push(drawn, discard);
        spyOn(game, 'promptForSelect').and.callFake((selectedPlayer: Player, properties: Parameters<Game['promptForSelect']>[1]) => {
            properties.onSelect?.(selectedPlayer, discard);
        });
        const determine = spyOn(player, 'determineHandResult').and.stub();
        const action = card.abilities.actions.find(action => action.title === 'Resolution: Ying-Ssi Chieh T\'ang');
        if(!action) {
            throw new Error('Expected Ying action');
        }
        action.executeHandler(action.createContext(player)); game.continue();
        expect(player.drawHand).toContain(drawn); expect(player.drawHand).not.toContain(discard); expect(determine).toHaveBeenCalled();
    });
    it('Reckoning preserves Shan Fan Showdowns restrictions using the incoming play type', () => {
        const {game, player, dude} = fixture(); const card = new ShanFanShowdown(player, {type_code: 'action'});
        const shootout = new Shootout(game, 'high noon', dude, game.townsquare.locationCard, {isJob: true}); game.shootout = shootout;
        const reaction = card.abilities.reactions[0], event = new Event('onPossesFormed', {shootout}).withPayload();
        reaction.executeHandler(Object.assign(reaction.createContext(event)[0], {target: dude})); game.continue();
        const noon = {source: card, ability: {playTypePlayed: () => 'noon'}};
        const resolution = {source: card, ability: {playTypePlayed: () => 'resolution'}};
        expect(player.modifyRank(1, noon)).toBe(true); expect(player.modifyRank(1, resolution)).toBe(false);
        game.effectEngine.onShootoutPhaseFinished(); expect(player.modifyRank(1, resolution)).toBe(true);
    });
    it('Reckoning preserves Decimator Arrays selected card through its value menu and expiry', () => {
        const {game, player} = fixture(); const card = new DecimatorArray(player, {type_code: 'goods'});
        const target = new GoodsCard(player, {type_code: 'goods', rank: 4, suit: 'Hearts'});
        target.location = 'draw hand'; player.drawHand.push(target); game.allCards.push(card, target);
        const originalValue = target.value, action = card.abilities.actions[0];
        spyOn(game, 'promptForValue').and.stub(); spyOn(player, 'determineHandResult').and.stub();
        action.executeHandler(Object.assign(action.createContext(player), {target})); game.continue();
        card.chooseValue(player, 9); expect(target.value).toBe(9);
        game.effectEngine.onShootoutRoundFinished(); expect(target.value).toBe(originalValue);
    });
    it('Reckoning preserves Hellstromme Plants selected reaction refresh without resetting other abilities', () => {
        const {game, player} = fixture(); const card = new HellstrommePlant9(player, {type_code: 'deed'});
        const target = new GoodsCard(player, {type_code: 'goods'}); target.location = 'play area'; target.booted = true;
        target.action({title: 'Other action', handler: () => true}); target.reaction({title: 'Chosen reaction', when: {onRoundEnded: () => true}, handler: () => true});
        target.abilities.actions[0].usage.increment(); target.abilities.reactions[0].usage.increment();
        game.allCards.push(card, target); spyOn(game, 'promptWithMenu').and.stub();
        const action = card.abilities.actions[0]; action.executeHandler(Object.assign(action.createContext(player), {target})); game.continue();
        card.refreshAbility(player, 'Chosen reaction');
        expect(target.booted).toBe(false); expect(target.abilities.reactions[0].usage.isUsed()).toBe(false);
        expect(target.abilities.actions[0].usage.isUsed()).toBe(true);
    });
    it('handles absent-opponent queries in a one-player shootout', () => {
        const {game, player, dude} = fixture(); game.shootout = new Shootout(game, 'high noon', dude, game.townsquare.locationCard, {isJob: true});
        const raven = new Raven(player, {type_code: 'legend'}), sheriff = new SheriffEliWaters(player, {type_code: 'dude'});
        const zeb = new ZebWhateleyDupont(player, {type_code: 'dude'});
        expect(raven.ravenHasEnoughOccupiedDeeds()).toBe(true); expect(sheriff.getEliBonus()).toBe(0);
        expect(zeb.opposingHighGritDude({player})).toBe(false);
    });
    it('passes Censures captured spell context to the opponents rank change', () => {
        const {game, player} = fixture(true), opponent = game.getPlayers()[1];
        const card = new Censure(player, {type_code: 'spell'}), action = card.abilities.actions[0];
        if(!(action instanceof SpellAction)) {
            throw new Error('Expected spell action');
        }
        spyOn(game, 'promptForYesNo').and.stub(); const rank = spyOn(opponent, 'modifyRank').and.returnValue(true);
        const context = action.createContext(player); action.spell.onSuccess(context); card.chooseOpponent(player);
        expect(rank).toHaveBeenCalledWith(2, context);
    });
    for(const cleanup of ['shooter', 'shootout end']) {
        it(`removes Wang Men Wus temporary token at ${cleanup}`, () => {
            const {game, player, dude} = fixture(true), opponent = game.getPlayers()[1];
            opponent.deck = {outfit: {title: 'Other home', wealth: 5}}; opponent.initialise();
            const opponentDude = new DudeCard(opponent, {type_code: 'dude'}); opponentDude.location = 'play area'; opponentDude.gamelocation = dude.gamelocation;
            opponent.cardsInPlay.push(opponentDude); game.allCards.push(opponentDude);
            const shootout = new Shootout(game, 'high noon', opponentDude, dude, {isSimulation: true}); game.shootout = shootout;
            shootout.leaderPosse.addToPosse(opponentDude); shootout.opposingPosse?.addToPosse(dude);
            const token = new DudeCard(player, {type_code: 'dude', title: 'Gunslinger'}); token.location = 'play area'; token.gamelocation = dude.gamelocation;
            player.cardsInPlay.push(token); game.allCards.push(token); spyOn(player, 'placeToken').and.returnValue(token);
            const card = new WangMenWu(player, {type_code: 'dude'}), reaction = card.abilities.reactions[0];
            const event = new Event('onPossesFormed', {shootout}).withPayload();
            reaction.executeHandler(reaction.createContext(event)[0]); game.continue();
            game.emit('onShooterToBePicked', new Event('onShooterToBePicked', {player: opponent}).withPayload()); game.continue();
            expect(token.location).toBe('play area');
            if(cleanup === 'shooter') {
                game.emit('onShooterToBePicked', new Event('onShooterToBePicked', {player}).withPayload());
            } else {
                game.emit('onShootoutPhaseFinished', new Event('onShootoutPhaseFinished', {shootout, phase: 'high noon'}).withPayload());
            }
            game.continue(); expect(token.location).toBe('out of game'); expect(player.cardsInPlay).not.toContain(token);
            expect(game.listenerCount('onShooterToBePicked')).toBe(0);
        });
    }
    for(const Card of [AmazingGrace, OnwardChristianSoldiers]) {
        it(`uses the incoming ability when applying ${Card.name} restrictions`, () => {
            const {game, player, dude} = fixture(true), opponent = game.getPlayers()[1];
            opponent.deck = {outfit: {title: 'Other home', wealth: 5}}; opponent.initialise();
            const card = new Card(player, {type_code: 'spell'}), action = card.abilities.actions[0];
            card.parent = dude; card.location = 'play area'; game.allCards.push(card);
            if(!(action instanceof SpellAction)) {
                throw new Error('Expected spell action');
            }
            if(Card === OnwardChristianSoldiers) {
                game.shootout = new Shootout(game, 'high noon', dude, game.townsquare.locationCard, {isJob: true});
                game.shootout.leaderPosse.addToPosse(dude);
            }
            action.spell.onSuccess(action.createContext(player));
            const actions = Card === AmazingGrace ? ['decreaseInfluence'] : ['decreaseBullets', 'setAsDraw'];
            for(const actionType of actions) {
                expect(dude.allowGameAction(actionType, {player: opponent, ability: {isCardAbility: () => false, playTypePlayed: () => 'noon'}})).toBe(true);
                expect(dude.allowGameAction(actionType, {player: opponent, ability: {isCardAbility: () => true, playTypePlayed: () => 'noon'}})).toBe(false);
                expect(dude.allowGameAction(actionType, {player, ability: {isCardAbility: () => true, playTypePlayed: () => 'noon'}})).toBe(true);
            }
        });
    }
    it('retains Full Moon Brotherhoods resolution context for its deferred draw bonus', () => {
        const {game, player, dude} = fixture(); const card = new FullMoonBrotherhood(player, {type_code: 'outfit'});
        const action = card.abilities.actions[0], context = Object.assign(action.createContext(player), {target: dude});
        const draw = spyOn(player, 'drawCardsToHand').and.stub();
        action.executeHandler(context); game.continue(); card.fmbBonus(player, 'draw');
        expect(draw).toHaveBeenCalledWith(2, context);
    });
    it('retains Comin Up Roses selected card through its deferred suit choice', () => {
        const {game, player} = fixture(); const card = new CominUpRoses(player, {type_code: 'action'}), target = new GoodsCard(player, {type_code: 'goods', rank: 4, suit: 'Clubs'});
        target.location = 'draw hand'; player.drawHand.push(target); game.allCards.push(target, card);
        spyOn(game, 'promptForSuit').and.stub(); spyOn(player, 'determineHandResult').and.stub();
        const action = card.abilities.actions[0]; action.executeHandler(Object.assign(action.createContext(player), {target})); game.continue();
        card.chooseSuit(player, 'Hearts'); expect(target.suit).toBe('Hearts');
        game.effectEngine.onShootoutRoundFinished(); expect(target.suit).toBe('Clubs');
    });
    it('continues Antoines discard choice when no optional job target exists', () => {
        const {game, player} = fixture(); const card = new AntoinePeterson(player, {type_code: 'dude'});
        const discard = spyOn(player, 'discardFromHand').and.callFake((amount: number, callback: Parameters<Player['discardFromHand']>[1]) => callback?.([]));
        const event = new Event('onCardEntersPlay', {card, player}).withPayload(), reaction = card.abilities.reactions[0];
        expect(() => {
            reaction.executeHandler(reaction.createContext(event)[0]); game.continue();
        }).not.toThrow(); expect(discard).toHaveBeenCalled();
    });
    it('treats Town Squares null owner as no owner for Siege of the Orphanage', () => {
        const {game, player, dude} = fixture(); const card = new SiegeOfTheOrphanage(player, {type_code: 'action'}), action = card.abilities.actions[0];
        game.shootout = new Shootout(game, 'high noon', dude, game.townsquare.locationCard, {isJob: true});
        expect(() => {
            action.executeHandler(action.createContext(player)); game.continue();
        }).not.toThrow();
    });
    it('logs Walters Creeks discarded card from the redraw callback collection', () => {
        const {game, player, dude} = fixture(); const card = new WaltersCreekDistillery(player, {type_code: 'deed'});
        const saloon = new DeedCard(player, {type_code: 'deed', keywords: 'Saloon'}); saloon.location = 'play area';
        const action = card.abilities.actions[0], log = spyOn(game, 'addMessage').and.stub();
        spyOn(player, 'redrawFromHand').and.callFake((amount: number, callback: Parameters<Player['redrawFromHand']>[1]) => callback?.([dude]));
        action.executeHandler(Object.assign(action.createContext(player), {target: saloon}));
        expect(() => game.continue()).not.toThrow();
        expect(log).toHaveBeenCalledWith('{0} uses {1} and boots {2} to discard {3} to draw a card', player, card, saloon, dude);
    });
    it('applies Ol Howards attached zero-control and zero-production effects to its deed', () => {
        const {game, player} = fixture(); const deed = new DeedCard(player, {type_code: 'deed', control: 2, production: 3});
        const card = new OlHoward(player, {type_code: 'dude'}); deed.location = card.location = 'play area'; card.parent = deed; deed.attachments.push(card); game.allCards.push(deed, card);
        card.applyPersistentEffects(); expect(deed.control).toBe(0); expect(deed.production).toBe(0);
    });
    it('uses the original movement frame for Morgan Stables extra-play restrictions', () => {
        const {game, player, dude} = fixture(); const card = new MorganStables(player, {type_code: 'outfit'});
        const drawn = new GoodsCard(player, {type_code: 'goods', rank: 4, suit: 'Clubs'}); drawn.location = 'draw deck'; player.drawDeck = [drawn]; game.allCards.push(drawn);
        const movementFrame = {player, ability: {isCardAbility: () => true, playTypePlayed: () => 'noon'}};
        const event = new Event('onDudeMoved', {card: dude, target: 'townsquare', options: {context: movementFrame}}).withPayload();
        expect(card.hasReactionFor(event, 'reaction')).toBe(true);
        spyOn(player, 'discardFromHand').and.callFake((amount: number, callback: Parameters<Player['discardFromHand']>[1]) => callback?.([]));
        const extraPlay = spyOn(game, 'makePlayOutOfOrder').and.stub(), reaction = card.abilities.reactions[0];
        reaction.executeHandler(reaction.createContext(event)[0]); game.continue();
        expect(extraPlay).toHaveBeenCalledWith(player, card, jasmine.objectContaining({title: 'Make another play (cannot be Actin\')'}));
    });
    it('moves Lukes named gadget target between the selected dudes', () => {
        const {game, player, dude} = fixture(); const recipient = new DudeCard(player, {type_code: 'dude'}); recipient.location = 'play area'; recipient.gamelocation = dude.gamelocation;
        const gadget = new GoodsCard(player, {type_code: 'goods', keywords: 'Gadget'}); gadget.location = 'play area'; gadget.parent = dude; dude.attachments.push(gadget);
        const card = new LukeTheErrandBoy(player, {type_code: 'dude'}), action = card.abilities.actions.find(action => action.title === 'Noon/Shootout: Luke, the Errand Boy');
        if(!action) {
            throw new Error('Expected Luke action');
        } game.allCards.push(recipient, gadget); player.cardsInPlay.push(recipient);
        const context = action.createContext(player); Reflect.set(context.targets, 'tGadget', gadget); Reflect.set(context.targets, 'tDude', recipient);
        action.executeHandler(context); game.continue(); expect(gadget.parent).toBe(recipient); expect(dude.attachments).not.toContain(gadget);
    });
    it('skips only weapon boot costs for Vasilis and keeps ghost-rock costs eligible', () => {
        const {game, player} = fixture(); const weapon = new GoodsCard(player, {type_code: 'goods'}), card = new VasilisTheBoar(player, {type_code: 'dude'});
        const action = card.abilities.actions.find(action => action.title === 'Vasilis the Boar'); if(!action) {
            throw new Error('Expected Vasilis action');
        }
        const use = spyOn(weapon, 'useAbility').and.callFake((usingPlayer: Player, options: Parameters<GoodsCard['useAbility']>[1]) => {
            expect(options?.skipCost?.(AbilityDsl.costs.bootSelf())).toBe(true); expect(options?.skipCost?.(AbilityDsl.costs.payGhostRock(1))).toBe(false);
        });
        action.executeHandler(Object.assign(action.createContext(player), {target: weapon})); game.continue(); expect(use).toHaveBeenCalled();
    });
    it('keeps Emres original event while replacing and retiring its pulled card', () => {
        const {game, player} = fixture(); const card = new EmreTheTurkishBear(player, {type_code: 'dude'});
        const originalCard = new GoodsCard(player, {type_code: 'goods', rank: 6, suit: 'Clubs'}), replacement = new GoodsCard(player, {type_code: 'goods', rank: 10, suit: 'Hearts'});
        originalCard.location = 'being played'; replacement.location = 'draw deck'; player.drawDeck = [replacement]; game.allCards.push(originalCard, replacement);
        const original = jasmine.createSpy('original pull');
        const event = new Event('onCardPulled', {card: originalCard, value: 6, suit: 'Clubs', props: {}}, original).withPayload();
        const reaction = card.abilities.reactions[0]; reaction.executeHandler(reaction.createContext(event)[0]); game.continue();
        event.executeHandler(); game.continue();
        expect(event.card).toBe(replacement); expect(original).toHaveBeenCalledWith(event); expect(player.discardPile).toContain(originalCard);
    });
    it('prompts once for Tummy Twister when two dudes move simultaneously to its deed', () => {
        const {game, player, dude} = fixture(); player.firstPlayer = true;
        const second = new DudeCard(player, {type_code: 'dude', title: 'Second'}), deed = new DeedCard(player, {type_code: 'deed', title: 'Infected deed'});
        const card = new TummyTwister(player, {type_code: 'action', keywords: 'Condition'}); card.parent = deed; deed.attachments.push(card);
        for(const candidate of [second, deed, card]) {
            candidate.location = 'play area'; game.allCards.push(candidate); player.cardsInPlay.push(candidate);
        }
        dude.gamelocation = second.gamelocation = deed.gamelocation = deed.uuid;
        const first = new Event('onDudeMoved', {card: dude, target: deed.uuid, options: {}}).withPayload(), next = new Event('onDudeMoved', {card: second, target: deed.uuid, options: {}}).withPayload();
        const simultaneous = new SimultaneousEvents(); simultaneous.addChildEvent(first); simultaneous.addChildEvent(next);
        expect(card.hasReactionFor(first, 'traitreaction')).toBe(true); expect(card.hasReactionFor(next, 'traitreaction')).toBe(false);
        const menu = spyOn(game, 'promptWithMenu').and.stub(), reaction = card.abilities.reactions[0];
        reaction.executeHandler(reaction.createContext(first)[0]); game.continue(); expect(menu).toHaveBeenCalledTimes(1);
        card.tummyTwisterInfect(player, second.uuid); game.continue(); expect(card.parent).toBe(second); expect(deed.attachments).not.toContain(card);
    });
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
        if(!(action instanceof SpellAction)) {
            throw new Error('Expected spell action');
        }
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
        if(!(action instanceof SpellAction)) {
            throw new Error('Expected spell action');
        }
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
        if(!action) {
            throw new Error('Expected Gillman action');
        }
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
        if(!(action instanceof SpellAction)) {
            throw new Error('Expected spell action');
        }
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
        if(!first || !second) {
            throw new Error('Expected printed actions');
        }
        const card = new Forget(player, {type_code: 'spell'}), action = card.abilities.actions[0];
        card.location = 'play area'; game.allCards.push(card);
        if(!(action instanceof SpellAction)) {
            throw new Error('Expected spell action');
        }
        spyOn(game, 'promptWithMenu').and.stub();
        const context = Object.assign(action.createContext(player), {target: dude});
        action.spell.onSuccess(context); card.blankAbility(player, 'Second');
        expect(first.cannotBeUsed).toBe(false);
        expect(second.cannotBeUsed).toBe(true);
        game.effectEngine.onRoundEnded();
        expect(second.cannotBeUsed).toBe(false);
    });
});
