import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type {PlayTarget} from '../../server/game/types/standardPlay.js';
import type {NamedCardData, DeckSearchContext} from '../../server/game/types/specializedPrompts.js';
import type {CardSelectionProperties} from '../../server/game/types/prompts.js';
import {player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';
import {spyMethods} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
import Automaton = require('../../server/game/Solo/automaton.js');
import NamePrompt = require('../../server/game/gamesteps/CardNamePrompt.js');
import ValuePrompt = require('../../server/game/gamesteps/valueprompt.js');
import DeckPrompt = require('../../server/game/gamesteps/DeckSearchPrompt.js');
import LocationPrompt = require('../../server/game/gamesteps/selectlocationprompt.js');
import RematchPrompt = require('../../server/game/gamesteps/RematchPrompt.js');

function game(player: Player) {
    const current = spyMethods(player.game, ['promptWithMenu', 'promptForSelect', 'queueSimpleStep', 'addAlert', 'addMessage', 'rematch', 'getPlayers']);
    current.isSolo = () => false; current.getPlayers.and.returnValue([player]);
    current.getNumberOfPlayers = () => 1;
    return Object.assign(current, {cardVisibility: spyMethods(current.cardVisibility, ['addRule', 'removeRule'])});
}
function catalogCard(name: string, code: string): NamedCardData {
    return {name, code, title: name, type: 'Dude', type_code: 'dude'};
}

describe('Specialized prompts', function() {
    it('names only catalog entries that satisfy the supplied condition', function() {
        const player = playerFixture();
        const match = jasmine.createSpy('match').and.callFake((data: NamedCardData) => data.code === 'allowed');
        const select = jasmine.createSpy('select');
        const testGame = game(player);
        testGame.cardData = {one: catalogCard('Allowed', 'allowed'), two: catalogCard('Other', 'other')};
        const prompt = new NamePrompt<Player, NamedCardData, Game>(testGame, {player, match, onSelect: select});
        prompt.continue();
        expect(testGame.promptWithMenu.calls.mostRecent().args[2].activePrompt.controls[0].method).toBe('handleSelectCardName');
        expect(prompt.handleSelectCardName(player, 'Unknown')).toBe(false);
        expect(prompt.handleSelectCardName(player, 'Other')).toBe(false);
        expect(prompt.handleSelectCardName(player, 'Allowed')).toBe(true);
        expect(select).toHaveBeenCalledWith(player, 'Allowed');
    });

    it('handles an empty card name with a custom cancel handler or the default alert', function() {
        const player = playerFixture();
        const testGame = game(player);
        testGame.cardData = [];
        const cancel = jasmine.createSpy('cancel');
        const first = new NamePrompt<Player, NamedCardData, Game>(testGame, {player, onSelect: () => true, onCancel: cancel});
        expect(first.handleSelectCardName(player, '')).toBe(true);
        expect(cancel).toHaveBeenCalled();
        const second = new NamePrompt<Player, NamedCardData, Game>(testGame, {player, onSelect: () => true, source: {title: 'Source'}});
        second.handleSelectCardName(player, null);
        expect(testGame.addAlert).toHaveBeenCalledWith('warning', '{0} does not name a card for {1}', player, second.source);
    });

    it('preserves numeric value buttons, face labels, and callback receiver identity', function() {
        const player = playerFixture();
        const testGame = game(player);
        const context = {chosen: [] as [Player, number][], select(owner: Player, value: number) {
            this.chosen.push([owner, value]);
        }};
        const prompt = new ValuePrompt(testGame, player, 'Pick', 'select', context, null);
        expect(prompt.getButtons(player)[2].text).toBe(8);
        prompt.onMenuCommand(player, 'setMax');
        expect(prompt.getValueText()).toBe('K');
        prompt.onMenuCommand(player, 'setMin');
        expect(prompt.getValueText()).toBe('A');
        prompt.onMenuCommand(player, 'setMore');
        prompt.onMenuCommand(player, 'returnValue');
        expect(context.chosen).toEqual([[player, 2]]);
        expect(prompt.isComplete()).toBe(true);
    });

    it('lets a human choose a value for the automaton while passing the automaton to the callback', function() {
        const human = playerFixture();
        const automaton = new Automaton(human.game, {username: 'Solo', settings: {}});
        automaton.getOpponent = () => human;
        const testGame = game(human);
        testGame.automaton = automaton;
        testGame.isSolo = () => true;
        const context = {select: jasmine.createSpy('select')};
        const condition = jasmine.createSpy('condition').and.returnValue(false);
        const prompt = new ValuePrompt(testGame, automaton, 'Pick', 'select', context, null, condition);
        expect(prompt.activeCondition(human)).toBe(true);
        expect(prompt.activePrompt(human).promptInfo).toEqual({type: 'info', message: 'Solo'});
        expect(condition).toHaveBeenCalledWith(automaton, 8);
        prompt.onMenuCommand(human, 'returnValue');
        expect(context.select).toHaveBeenCalledWith(automaton, 8);
    });

    it('rejects value changes from another human player', function() {
        const player = playerFixture();
        const prompt = new ValuePrompt(game(player), player, 'Pick', 'select', {select: () => true}, null);
        expect(prompt.onMenuCommand(playerFixture(player.game, 'other'), 'setMax')).toBe(false);
        expect(prompt.currentValue).toBe(8);
    });

    it('reveals a searched deck only to its owner and shuffles after prompt resolution', function() {
        const player = spyMethods(playerFixture(), ['searchDrawDeck', 'shuffleDrawDeck']);
        const card = cardFixture(player); card.location = 'draw deck';
        player.searchDrawDeck.and.returnValue([card]);
        const testGame = game(player);
        const select = jasmine.createSpy('select');
        const cancel = jasmine.createSpy('cancel');
        const prompt = new DeckPrompt<PlayTarget, Player, Game>(testGame, player, {cardType: 'dude', numToSelect: 2, onSelect: select, onCancel: cancel});
        prompt.continue();
        const selection = testGame.promptForSelect.calls.mostRecent().args[1] as CardSelectionProperties<PlayTarget, Player, DeckSearchContext<PlayTarget>>;
        const condition = selection.cardCondition;
        if(typeof condition !== 'function') {
            throw new Error('Expected search predicate');
        }
        expect(Object.keys(selection.context)).toEqual(['selectedCards']);
        expect(selection.mode).toBe('upTo');
        expect(selection.numCards).toBe(2);
        expect(condition(card, selection.context)).toBe(true);
        expect(prompt.revealDrawDeckCards(card, player)).toBe(true);
        expect(prompt.revealDrawDeckCards(card, playerFixture(player.game, 'other'))).toBe(false);
        expect(defined(selection.onSelect)(player, [card])).toBe(true);
        expect(select).toHaveBeenCalledWith(player, [card]);
        expect(defined(selection.onCancel)(player)).toBe(true);
        expect(cancel).toHaveBeenCalledWith(player, undefined);
        testGame.queueSimpleStep.calls.mostRecent().args[0]();
        expect(player.shuffleDrawDeck).toHaveBeenCalled();
        expect(testGame.cardVisibility.removeRule).toHaveBeenCalledWith(testGame.cardVisibility.addRule.calls.mostRecent().args[0]);
    });

    it('searches only the requested top cards and includes matching owned extra locations', function() {
        const player = spyMethods(playerFixture(), ['searchDrawDeck', 'shuffleDrawDeck']);
        const card = cardFixture(player); card.location = 'discard pile';
        player.searchDrawDeck.and.returnValue([]);
        const prompt = new DeckPrompt<PlayTarget, Player, Game>(game(player), player, {numCards: 3, additionalLocations: ['discard pile']});
        prompt.continue();
        expect(player.searchDrawDeck.calls.first().args[0]).toBe(3);
        expect(prompt.inAdditionalLocation(card)).toBe(true);
        expect(prompt.revealDrawDeckCards(card, player)).toBe(false);
    });

    it('adds Town Square and passes the actual location card to selection', function() {
        const player = spyMethods(playerFixture(), ['clearSelectedCards', 'clearSelectableCards', 'setSelectedCards', 'getOpponent']);
        const testGame = game(player);
        const select = jasmine.createSpy('select').and.returnValue(true);
        const condition = jasmine.createSpy('condition').and.returnValue(true);
        const prompt = new LocationPrompt<PlayTarget, Player, undefined, Game>(testGame, player, {cardCondition: condition, onSelect: select});
        expect(condition).toHaveBeenCalledWith(testGame.townsquare.locationCard);
        expect(prompt.properties.additionalButtons).toContain({text: 'Town Square', arg: 'townsquare'});
        prompt.onMenuCommand(player, 'townsquare');
        expect(select).toHaveBeenCalledWith(player, testGame.townsquare.locationCard);
    });

    it('excludes Town Square when its matcher condition rejects it', function() {
        const player = spyMethods(playerFixture(), ['clearSelectedCards', 'clearSelectableCards', 'setSelectedCards', 'getOpponent']);
        const prompt = new LocationPrompt<PlayTarget, Player, undefined, Game>(game(player), player, {cardCondition: {condition: () => false}});
        expect(prompt.properties.additionalButtons).toEqual([]);
        expect(prompt.onMenuCommand(playerFixture(undefined, 'other'), 'townsquare')).toBe(false);
    });

    it('starts a rematch after every player agrees', function() {
        const player = playerFixture(undefined, 'Alice');
        const other = playerFixture(player.game, 'Bob');
        const testGame = game(player);
        testGame.getPlayers.and.returnValue([player, other]);
        const prompt = new RematchPrompt(testGame, player);
        expect(prompt.isComplete()).toBe(false);
        prompt.onMenuCommand(other, 'yes');
        expect(prompt.isComplete()).toBe(true);
        prompt.onCompleted();
        expect(testGame.rematch).toHaveBeenCalled();
    });

    it('cancels a rematch when a player declines', function() {
        const player = playerFixture(undefined, 'Alice');
        const other = playerFixture(player.game, 'Bob');
        const testGame = game(player);
        testGame.getPlayers.and.returnValue([player, other]);
        const prompt = new RematchPrompt(testGame, player);
        prompt.onMenuCommand(other, 'no');
        expect(prompt.isComplete()).toBe(true);
        prompt.onCompleted();
        expect(testGame.rematch).not.toHaveBeenCalled();
    });
});
