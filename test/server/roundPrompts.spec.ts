import type {RoundPromptCard, RoundPromptPlayer, RoundPromptGame, SoloRoundChoices} from '../../server/game/types/roundPrompts.js';
import {defined} from '../helpers/assertions.js';
import type {SpyMethods} from '../helpers/spies.js';
type Card = RoundPromptCard & {getCoreFaction(): string};
type TestPlayer = RoundPromptPlayer<Card> & SoloRoundChoices<Card, TestPlayer> & SpyMethods<'setPrompt' | 'cancelPrompt' | 'startPosse' | 'discardCards' | 'payUpkeep' | 'setSelectedCards' | 'clearSelectedCards' | 'setSelectableCards' | 'clearSelectableCards'>;
type TestGame = RoundPromptGame<Card, TestPlayer> & SpyMethods<'promptForSelect' | 'promptWithMenu' | 'addMessage' | 'addAlert' | 'raiseEvent' | 'queueSimpleStep'>;
import ReadyPrompt = require('../../server/game/gamesteps/readyprompt.js');
import GrifterPrompt = require('../../server/game/gamesteps/setup/grifterprompt.js');
import StartingPossePrompt = require('../../server/game/gamesteps/setup/startingposseprompt.js');
import NightfallPrompt = require('../../server/game/gamesteps/nightfall/nightfallprompt.js');
import DiscardPrompt = require('../../server/game/gamesteps/nightfall/discardprompt.js');
import DiscardToHandSizePrompt = require('../../server/game/gamesteps/nightfall/discardtohandsizeprompt.js');
import UpkeepPrompt = require('../../server/game/gamesteps/upkeep/upkeepprompt.js');

function player(name: string, extra: Partial<TestPlayer> = {}): TestPlayer {
    const p: TestPlayer = {name, getOpponent: () => p, getCardsToDiscardOnNightfall: () => [], getCardsToDiscardDownToHandSize: () => [], getCardsToDiscardForUpkeep: () => [], hand: [], cardsInPlay: [], ghostrock: 3, handSize: 5, availableGrifterActions: 1,
        equals: (other: unknown) => other === p, setPrompt: jasmine.createSpy('setPrompt'), cancelPrompt: jasmine.createSpy('cancelPrompt'),
        getFaction: () => 'lawdogs', createContext: () => ({}), getReducedCost: () => 1, startPosse: jasmine.createSpy('startPosse'),
        getNumberOfDiscardsAtNightfall: () => 1, discardAllDuringNightfall: () => false, isOverHandsizeLimit: () => false,
        discardCards: jasmine.createSpy('discardCards').and.callFake((_cards: Card[], callback?: () => void) => {
            if(callback) {
                callback();
            }
        }),
        determineUpkeep: () => 2, payUpkeep: jasmine.createSpy('payUpkeep'), setSelectedCards: jasmine.createSpy('setSelectedCards'),
        clearSelectedCards: jasmine.createSpy('clearSelectedCards'), setSelectableCards: jasmine.createSpy('setSelectableCards'), clearSelectableCards: jasmine.createSpy('clearSelectableCards')};
    return Object.assign(p, extra);
}
function card(controller: TestPlayer, extra: Partial<Card> = {}): Card {
    return Object.assign({controller, uuid: 'test', game: {}, isParticipating: () => false, isWanted: () => false, allowGameAction: () => true, code: 'test', title: 'Test', location: 'hand', startingSize: 1,
        getType: () => 'dude', hasKeyword: () => false, isCore: () => false, isUnique: () => true,
        getCoreFaction: () => 'NONE', startingCondition: () => true, isScripted: () => true}, extra);
}
function game(players: TestPlayer[] = []): TestGame {
    return {getPlayers: () => players, getPlayersInFirstPlayerOrder: () => players, getPlayerByName: (name: string) => players.find(p => p.name === name),
        isSolo: () => false, promptForSelect: jasmine.createSpy('promptForSelect'), promptWithMenu: jasmine.createSpy('promptWithMenu'),
        addMessage: jasmine.createSpy('addMessage'), addAlert: jasmine.createSpy('addAlert'), raiseEvent: jasmine.createSpy('raiseEvent'),
        queueSimpleStep: jasmine.createSpy('queueSimpleStep')};
}

describe('round prompt selection and readiness', () => {
    it('keeps absent readiness flags absent until a player confirms', () => {
        const p = player('one'); const g = game([p]); const ready = new ReadyPrompt(g); const nightfall = new NightfallPrompt(g); const setup = new StartingPossePrompt(g);
        expect(ready.completionCondition(p)).toBeUndefined(); expect(nightfall.completionCondition(p)).toBeUndefined(); expect(setup.completionCondition(p)).toBeUndefined();
        ready.onMenuCommand(p); nightfall.onMenuCommand(p); expect(ready.completionCondition(p)).toBe(true); expect(p.passTurn).toBe(true);
    });
    it('prompts only for unscripted grifters and completes through readiness', () => {
        const p = player('one'); const g = game([p]); const prompt = new GrifterPrompt(g); p.cardsInPlay = [card(p, {hasKeyword: () => true})];
        expect(prompt.completionCondition(p)).toBe(true); p.cardsInPlay[0].isScripted = () => false; expect(prompt.completionCondition(p)).toBe(false);
        expect(prompt.activePrompt().menuTitle).toBe('Use unscripted Grifter?'); prompt.onMenuCommand(p); expect(prompt.completionCondition(p)).toBe(true);
        expect(g.addMessage).toHaveBeenCalledWith('{0} is ready to play', p);
    });
    it('validates starting size, grifter size and unique duplicates', () => {
        const p = player('one'); const prompt = new StartingPossePrompt(game([p])); p.hand = [card(p, {startingSize: 6})];
        expect(prompt.validateStartingPosse(p)).toBe('Too many cards (6) in starting gang');
        p.hand = [card(p, {startingSize: 2, hasKeyword: () => true})]; expect(prompt.validateStartingPosse(p)).toBe('Too many Grifters (2) in starting gang');
        p.hand = [card(p), card(p)]; expect(prompt.validateStartingPosse(p)).toBe('Starting multiple copies of unique card');
    });
    it('validates core deeds and starting conditions without rejecting a normal posse', () => {
        const p = player('one'); const prompt = new StartingPossePrompt(game([p])); p.hand = [card(p, {getType: () => 'deed'})];
        expect(prompt.validateStartingPosse(p)).toBe('Only Core deeds can be in the starting gang');
        p.hand = [card(p, {isCore: () => true, getCoreFaction: () => 'morgan'})]; expect(prompt.validateStartingPosse(p)).toContain('does not match player faction');
        p.hand = [card(p, {startingCondition: () => false})]; expect(prompt.validateStartingPosse(p)).toContain('does not match starting condition');
        p.hand = [card(p)]; expect(prompt.validateStartingPosse(p)).toBeUndefined();
    });
    it('preserves the existing missing-sum behavior of starting-posse cost validation', () => {
        const p = player('one', {ghostrock: 0, getReducedCost: () => 20}); p.hand = [card(p)]; const prompt = new StartingPossePrompt(game([p]));
        expect(prompt.validateStartingPosse(p)).toBeUndefined();
    });
    it('retains the prompt validation flag and only rounds up valid selections', () => {
        const p = player('one'); const prompt = new StartingPossePrompt(game([p])); p.hand = [card(p, {startingSize: 6})];
        expect(defined(prompt.activePrompt(p).promptInfo).type).toBe('danger'); prompt.onMenuCommand(p); expect(p.startPosse).not.toHaveBeenCalled();
        p.hand = [card(p)]; expect(prompt.activePrompt(p).promptInfo).toEqual({}); prompt.onMenuCommand(p); expect(p.startPosse).toHaveBeenCalled();
    });
    it('queues nightfall selections with live current-player ownership and advances after selection', () => {
        const first = player('first'); const second = player('second'); const g = game([first, second]); const prompt = new DiscardPrompt(g);
        expect(prompt.continue()).toBe(false); const props = g.promptForSelect.calls.mostRecent().args[1]; const chosen = card(first);
        expect(props.multiSelect).toBe(true); expect(props.numCards).toBe(1); expect(props.cardCondition(chosen)).toBe(true);
        props.onSelect(first, [chosen]); expect(first.discardCards).toHaveBeenCalledWith([chosen]); expect(prompt.currentPlayer).toBe(second);
        expect(props.cardCondition(chosen)).toBe(false);
    });
    it('advances to the next player when the discard-all player has an empty hand', () => {
        const first = player('first', {discardAllDuringNightfall: () => true}); const second = player('second'); const third = player('third');
        const g = game([first, second, third]); const prompt = new DiscardPrompt(g); expect(prompt.continue()).toBe(false); expect(prompt.currentPlayer).toBe(second);
        expect(g.queueSimpleStep).toHaveBeenCalled(); expect(first.discardCards).not.toHaveBeenCalled();
    });
    it('reverses the selected discard array in place to preserve discard-pile order', () => {
        const p = player('one', {handSize: 1, isOverHandsizeLimit: () => true}); const first = card(p); const second = card(p, {code: 'other'}); p.hand = [first, second, card(p)];
        const g = game([p]); const prompt = new DiscardToHandSizePrompt(g); expect(prompt.continue()).toBe(false); const props = g.promptForSelect.calls.mostRecent().args[1];
        expect(props.mode).toBe('exactly'); expect(props.numCards).toBe(2); const chosen = [first, second]; props.onSelect(p, chosen);
        expect(chosen).toEqual([second, first]); expect(p.discardCards.calls.mostRecent().args[0]).toBe(chosen);
        expect(props.onCancel(p)).toBe(true); prompt.continue(); expect(g.raiseEvent).toHaveBeenCalledWith('onHandsizeLimitChecked');
    });
    it('toggles upkeep selections, rejects unaffordable upkeep and clears highlights after payment', () => {
        const p = player('one', {ghostrock: 1}); const c = card(p, {location: 'play area', upkeep: 2}); p.cardsInPlay = [c];
        const prompt = new UpkeepPrompt(game([p])); prompt.onCardClicked(p, c); expect(prompt.selectedCards).toEqual([c]); prompt.onCardClicked(p, c); expect(prompt.selectedCards).toEqual([]);
        expect(prompt.onMenuCommand(p)).toBe(false); p.ghostrock = 3; expect(prompt.onMenuCommand(p)).toBe(true);
        expect(p.payUpkeep).toHaveBeenCalledWith(2); expect(p.clearSelectedCards).toHaveBeenCalled(); expect(p.clearSelectableCards).toHaveBeenCalled(); expect(prompt.isComplete()).toBe(true);
    });
    it('discards selected upkeep cards before paying and preserves zero fallback calculation', () => {
        const p = player('one'); const c = card(p, {upkeep: 2}); const prompt = new UpkeepPrompt(game([p])); prompt.selectedCards = [c];
        expect(prompt.onMenuCommand(p)).toBe(true); expect(p.discardCards.calls.mostRecent().args[2]).toEqual({isUpkeep: true}); expect(p.payUpkeep).toHaveBeenCalledWith(2);
        p.ghostrock = 0; expect(prompt.getRequiredUpkeep(p, 0)).toBe(2);
    });
    it('routes Solo upkeep choices to the automaton and manual fallback to its opponent', () => {
        const human = player('human'); const automaton = player('automaton', {ghostrock: 0, getOpponent: () => human, getCardsToDiscardForUpkeep: () => []});
        const g = game([human, automaton]); g.isSolo = () => true; g.automaton = automaton; const prompt = new UpkeepPrompt(g); prompt.handleSolo();
        expect(g.promptWithMenu.calls.mostRecent().args[0]).toBe(human); const props = g.promptWithMenu.calls.mostRecent().args[2]; expect(props.activePrompt.buttons[0].arg).toBe('manualForAutomaton');
        automaton.ghostrock = 3; expect(prompt.onMenuCommand(human, 'manualForAutomaton')).toBe(true); expect(automaton.payUpkeep).toHaveBeenCalledWith(2);
    });
});
