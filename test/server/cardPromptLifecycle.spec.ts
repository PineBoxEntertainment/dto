import SelectCardPrompt = require('../../server/game/gamesteps/selectcardprompt.js');
import AnonymousSpectator = require('../../server/game/anonymousspectator.js');
import Automaton = require('../../server/game/Solo/automaton.js');
import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type {PlayTarget} from '../../server/game/types/standardPlay.js';
import type {CardType} from '../../server/types/cards.js';
import type {SelectionState} from '../../server/game/types/selectors.js';
import {game as gameFixture, player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';

function card(uuid: string, controller: Player, type: CardType = 'dude') {
    const result = Object.assign(cardFixture(controller, {title: uuid, type_code: type}), {type});
    result.uuid = uuid; result.location = 'draw deck';
    result.getType = () => result.type; result.allowGameAction = () => true;
    return result;
}
function fixture() {
    const game = Object.assign(gameFixture(), {solo: false});
    const alice = playerFixture(game, 'Alice');
    const bob = new Automaton(game, {username: 'Bob', settings: {}});
    alice.getOpponent = () => bob; bob.getOpponent = () => alice;
    const players = [alice, bob];
    game.isSolo = () => game.solo;
    game.getPlayers = (includeAutomaton = true) => players.filter(player => includeAutomaton || player !== game.automaton);
    game.getNumberOfPlayers = () => players.length;
    game.allCards = [card('one', alice), card('two', alice)];
    game.currentPhase = 'high noon';
    const context: SelectionState<PlayTarget> & {game: Game; player: Player} = {game, player: alice};
    return {game, alice, bob, context};
}

describe('card prompt lifecycle and serialized state', () => {
    it('serializes card buttons without mutating the source and evaluates live disabled callbacks', () => {
        const {game, alice} = fixture();
        let disabled = false;
        const button = { card: game.allCards[0], text: 'Override', arg: 'custom', disabled: () => disabled };
        alice.setPrompt({ selectCard: true, buttons: [button] });
        const first = alice.promptState.getState();
        expect(first.buttons[0].card).toEqual({code: 'fixture', title: 'one', type: 'dude'});
        expect(first.buttons[0].text).toBe('Override');
        expect(first.buttons[0].arg).toBe('custom');
        expect(first.buttons[0].disabled).toBe(false);
        expect(button.card).toBe(game.allCards[0]);
        expect(typeof button.disabled).toBe('function');
        disabled = true;
        expect(alice.promptState.getState().buttons[0].disabled).toBe(true);
    });

    it('retains selection identity, order, and the existing cancelPrompt field reset behavior', () => {
        const {game, alice} = fixture();
        alice.setPrompt({ selectCard: true, selectOrder: true, popupStayOpen: true, promptTitle: 'Source' });
        alice.setSelectedCards([game.allCards[1], game.allCards[0]]);
        alice.setSelectableCards([game.allCards[0]]);
        expect(alice.selectedCards).toBe(alice.promptState.selectedCards);
        expect<unknown>(alice.promptState.getCardSelectionState(game.allCards[0])).toEqual({ order: 2, selected: true, selectable: true, unselectable: false });
        expect<unknown>(alice.promptState.getCardSelectionState(game.allCards[1])).toEqual({ order: 1, selected: true, selectable: false, unselectable: true });
        expect(alice.promptState.getCardSelectionState(card('one', alice)).selected).toBe(false);
        alice.cancelPrompt();
        const state = alice.promptState.getState();
        expect(state.selectCard).toBe(false);
        expect(state.selectOrder).toBe(true);
        expect(state.popupStayOpen).toBe(true);
        expect(state.promptTitle).toBe('Source');
        expect(state.buttons).toEqual([]);
        expect(alice.promptState.selectedCards).toEqual([game.allCards[1], game.allCards[0]]);
    });

    it('normalizes absent card arrays and supports the legacy selected flag', () => {
        const {game, alice} = fixture();
        alice.promptState.setSelectedCards(null);
        alice.promptState.setSelectableCards(undefined);
        game.allCards[0].selected = true;
        expect(alice.promptState.selectedCards).toEqual([]);
        expect(alice.getSelectableCards()).toEqual([]);
        expect(alice.promptState.getCardSelectionState(game.allCards[0]).selected).toBe(true);
        alice.promptState.setPromptInfo('info', 'Message');
        expect(alice.promptState.getState().promptInfo).toEqual({type: 'info', message: 'Message'});
        alice.promptState.clearPromptInfo();
        expect(alice.promptState.getState().promptInfo).toEqual({});
    });

    it('reveals eligible cards only to the choosing player and removes the rule on cancellation', () => {
        const {game, alice, bob, context} = fixture();
        const previous = card('previous', alice);
        alice.setSelectedCards([previous]);
        const prompt = new SelectCardPrompt<PlayTarget, Player, SelectionState<PlayTarget> | undefined, Game>(game, alice, { context, revealTargets: true, cardCondition: candidate => candidate === game.allCards[0] });
        const initialRules = game.cardVisibility.rules.length;
        expect(prompt.continue()).toBe(false);
        prompt.continue();
        expect(game.cardVisibility.rules.length).toBe(initialRules + 1);
        expect(game.cardVisibility.isVisible(game.allCards[0], alice)).toBe(true);
        expect(game.cardVisibility.isVisible(game.allCards[1], alice)).toBe(false);
        expect(game.cardVisibility.isVisible(game.allCards[0], bob)).toBe(false);
        prompt.cancelStep();
        expect(game.cardVisibility.rules.length).toBe(initialRules);
        expect(game.cardVisibility.isVisible(game.allCards[0], alice)).toBe(false);
        expect(alice.promptState.selectedCards).toEqual([previous]);
        expect(alice.getSelectableCards()).toEqual([]);
        expect(context.selectedCards).toEqual([]);
    });

    it('cleans up reveals and restores previous selections after successful automatic selection', () => {
        const {game, alice, context} = fixture();
        const previous = card('previous', alice);
        alice.setSelectedCards([previous]);
        let selected: PlayTarget | PlayTarget[] | undefined;
        const prompt = new SelectCardPrompt<PlayTarget, Player, SelectionState<PlayTarget> | undefined, Game>(game, alice, { context, autoSelect: true, revealTargets: true,
            cardCondition: candidate => candidate === game.allCards[0], onSelect: (_player, result) => {
                selected = result; return true;
            } });
        const rules = game.cardVisibility.rules.length;
        expect(prompt.continue()).toBe(true);
        expect(selected).toBe(game.allCards[0]);
        expect(alice.promptState.selectedCards).toEqual([previous]);
        expect(game.cardVisibility.rules.length).toBe(rules);
    });

    it('keeps rejected selections pending and reinstalls the reveal rule on the next continuation', () => {
        const {game, alice, context} = fixture();
        const prompt = new SelectCardPrompt<PlayTarget, Player, SelectionState<PlayTarget> | undefined, Game>(game, alice, { context, revealTargets: true, onSelect: () => false });
        const rules = game.cardVisibility.rules.length;
        prompt.continue();
        prompt.onCardClicked(alice, game.allCards[0]);
        expect(prompt.isComplete()).toBe(false);
        expect(prompt.selectedCards).toEqual([]);
        expect(game.cardVisibility.rules.length).toBe(rules);
        prompt.continue();
        expect(game.cardVisibility.rules.length).toBe(rules + 1);
        prompt.cancelStep();
    });

    it('routes Solo selection and toggles to the automaton while displaying the prompt to its opponent', () => {
        const {game, alice, bob, context} = fixture();
        game.solo = true;
        game.automaton = bob;
        const calls: unknown[][] = [];
        const prompt = new SelectCardPrompt<PlayTarget, Player, SelectionState<PlayTarget> | undefined, Game>(game, bob, { context, onCardToggle: (player, selected) => calls.push(['toggle', player, selected]),
            onSelect: (player, selected) => {
                calls.push(['select', player, selected]); return true;
            } });
        prompt.continue();
        expect(prompt.choosingPlayer).toBe(alice);
        expect(alice.promptState.getState().promptInfo).toEqual({type: 'info', message: 'Bob'});
        expect(prompt.onCardClicked(bob, game.allCards[0])).toBe(false);
        prompt.onCardClicked(alice, game.allCards[0]);
        expect(calls).toEqual([['toggle', bob, game.allCards[0]], ['select', bob, game.allCards[0]]]);
    });

    it('routes Solo menu and cancel callbacks to the automaton and honors cancel vetoes', () => {
        const {game, alice, bob, context} = fixture();
        game.solo = true;
        game.automaton = bob;
        const calls: unknown[][] = [];
        const prompt = new SelectCardPrompt<PlayTarget, Player, SelectionState<PlayTarget> | undefined, Game>(game, bob, { context, onMenuCommand: (player, arg) => {
            calls.push([player, arg]); return false;
        },
        onCancel: player => {
            calls.push([player, 'cancel']); return false;
        } });
        prompt.onMenuCommand(alice, 'custom');
        prompt.onMenuCommand(alice, 'done');
        expect(calls).toEqual([[bob, 'custom'], [bob, 'cancel']]);
        expect(prompt.isComplete()).toBe(false);
    });

    it('deselects cards that depended on a removed selection and retains source prompt titles', () => {
        const {game, alice, context} = fixture();
        const prompt = new SelectCardPrompt<PlayTarget, Player, SelectionState<PlayTarget> | undefined, Game>(game, alice, { context, numCards: 0, source: {title: 'Source'},
            cardCondition: (candidate, ctx) => candidate === game.allCards[0] || (ctx?.selectedCards || []).includes(game.allCards[0]) });
        prompt.onCardClicked(alice, game.allCards[0]);
        prompt.onCardClicked(alice, game.allCards[1]);
        expect(prompt.selectedCards).toEqual(game.allCards);
        prompt.onCardClicked(alice, game.allCards[0]);
        expect(prompt.selectedCards).toEqual([]);
        expect(prompt.activePrompt().promptTitle).toBe('Source');
        expect(prompt.waitingPrompt().menuTitle).toBe('Waiting for opponent to use Source');
    });

    it('continues supporting context-free predicates without manufacturing a context', () => {
        const {game, alice} = fixture();
        let received: unknown = 'not called';
        const prompt = new SelectCardPrompt<PlayTarget, Player, SelectionState<PlayTarget> | undefined, Game>(game, alice, { cardCondition: (_candidate, context) => {
            received = context; return true;
        } });
        prompt.onCardClicked(alice, game.allCards[0]);
        expect(received).toBeUndefined();
        expect(prompt.isComplete()).toBe(true);
    });

    it('preserves setup, spectator and revealed draw-hand visibility rules', () => {
        const {game, alice, bob} = fixture();
        const spectator = new AnonymousSpectator();
        const selected = game.allCards[0];
        selected.location = 'play area';
        game.currentPhase = 'setup';
        expect(game.cardVisibility.isVisible(selected, bob)).toBe(false);
        selected.getType = () => 'outfit';
        expect(game.cardVisibility.isVisible(selected, bob)).toBe(true);
        selected.getType = () => 'dude';
        alice.readyToStart = bob.readyToStart = true;
        expect(game.cardVisibility.isVisible(selected, bob)).toBe(true);
        selected.location = 'hand';
        game.showHand = true;
        expect(game.cardVisibility.isVisible(selected, spectator)).toBe(true);
        expect(game.cardVisibility.isVisible(selected, bob)).toBe(false);
        selected.location = 'draw hand';
        bob.drawHandRevealed = true;
        expect(game.cardVisibility.isVisible(selected, bob)).toBe(true);
    });
});
