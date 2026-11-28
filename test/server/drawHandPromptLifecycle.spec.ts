import {spyObject, type SpyMethods} from '../helpers/spies.js';
import type {DrawHandCard, DrawHandPlayer, DrawHandGame, DrawCount} from '../../server/game/types/drawHands.js';
type TestPlayer = DrawHandPlayer<DrawHandCard> & SpyMethods<'setPrompt' | 'cancelPrompt' | 'setSelectedCards' | 'setSelectableCards' | 'clearSelectedCards' | 'clearSelectableCards' | 'drawCardsToDrawHand' | 'discardCards' | 'hasCardsToDraw'>;
interface Fixture {
    player: TestPlayer;
    game: DrawHandGame<DrawHandCard, TestPlayer>
}
import DrawHandPrompt = require('../../server/game/gamesteps/shootout/drawhandprompt.js');

describe('Draw-hand prompt migration compatibility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.player = Object.assign(spyObject('player', ['setPrompt', 'cancelPrompt', 'setSelectedCards',
            'setSelectableCards', 'clearSelectedCards', 'clearSelectableCards', 'drawCardsToDrawHand',
            'discardCards', 'hasCardsToDraw']), {name: 'first', drawHand: [], redrawBonus: 0});
        this.game = {isSolo: () => false, getPlayers: () => [this.player], addMessage: jasmine.createSpy('message')};
    });

    it('clamps draw counts to five and toggles selections within the redraw limit', function(this: Fixture) {
        const count: DrawCount<TestPlayer> = {player: this.player, number: 3, redraw: 1, handDrawn: true};
        const prompt = new DrawHandPrompt(this.game, [count]);
        const first = {location: 'draw hand'};
        const second = {location: 'draw hand'};
        expect(count.number).toBe(5);
        prompt.onCardClicked(this.player, first);
        expect(prompt.onCardClicked(this.player, second)).toBe(false);
        expect(prompt.selectedCards.first).toEqual([first]);
        prompt.onCardClicked(this.player, first);
        expect(prompt.selectedCards.first).toEqual([]);
    });

    it('waits for the draw event before advancing and skips a zero redraw', function(this: Fixture) {
        const callbacks: (() => unknown)[] = [];
        this.player.drawCardsToDrawHand.and.returnValue({thenExecute: (handler: () => unknown) => callbacks.push(handler)});
        const count: DrawCount<TestPlayer> = {player: this.player, number: 6, redraw: 0};
        const prompt = new DrawHandPrompt(this.game, [count]);
        expect(prompt.onMenuCommand(this.player, 'draw')).toBe(false);
        expect(count.handDrawn).toBeUndefined();
        callbacks[0]();
        expect(count.handDrawn).toBe(true);
        expect(count.handRedrawn).toBe(true);
        expect(this.player.setSelectableCards).not.toHaveBeenCalled();
    });

    it('requires five cards while cards remain and permits a short exhausted hand', function(this: Fixture) {
        const prompt = new DrawHandPrompt(this.game);
        this.player.drawHand = Array.from({length: 4}, () => ({location: 'draw hand'}));
        this.player.hasCardsToDraw.and.returnValue(true);
        expect(prompt.onMenuCommand(this.player, 'revealdraw')).toBe(false);
        expect(prompt.promptInfo.type).toBe('danger');
        this.player.hasCardsToDraw.and.returnValue(false);
        expect(prompt.onMenuCommand(this.player, 'revealdraw')).toBe(true);
        expect(this.player.drawHandSelected).toBe(true);
        expect(prompt.promptInfo).toEqual({});
    });

    it('uses the already-drawn lowball hand and presents Ready directly', function(this: Fixture) {
        this.game.currentPhase = 'gambling';
        const prompt = new DrawHandPrompt(this.game);
        expect(prompt.continue()).toBe(false);
        expect(prompt.getDrawCount(this.player).handDrawn).toBe(true);
        expect(prompt.getDrawCount(this.player).handRedrawn).toBe(true);
        expect(this.player.setPrompt.calls.mostRecent().args[0].menuTitle).toBe('Reveal draw hand?');
        expect(this.player.drawCardsToDrawHand).not.toHaveBeenCalled();
    });
});
