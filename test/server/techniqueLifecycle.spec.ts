import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';

import DudeCard = require('../../server/game/dudecard.js');

import {game as gameFixture, player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';

import Event = require('../../server/game/event.js');
import type {TechniqueContext} from '../../server/game/types/techniques.js';
interface Fixture {
    game: WithSpies<Game, 'addMessage' | 'addAlert' | 'getAvailableKfDudes' | 'promptForSelect' | 'promptForYesNo' | 'resolveGameAction'>;
    player: WithSpies<Player, 'pullForKungFu' | 'moveCard'>;
    card: DrawCard;
    dude: DudeCard;
    action: TechniqueAction;
    context: TechniqueContext;
    success: jasmine.Spy;
    fail: jasmine.Spy;
}
import TechniqueAction = require('../../server/game/techniqueaction.js');

describe('Technique execution compatibility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spyMethods(gameFixture(), ['addMessage', 'addAlert', 'getAvailableKfDudes', 'promptForSelect', 'promptForYesNo', 'resolveGameAction']);
        this.game.resolveGameAction.and.returnValue(new Event('resolved', {}));
        this.player = spyMethods(playerFixture(this.game), ['pullForKungFu', 'moveCard']);
        this.card = cardFixture(this.player, {type_code: 'action', code: 'source'});
        this.card.hasKeyword = () => true;
        this.success = jasmine.createSpy('success');
        this.fail = jasmine.createSpy('fail');
        this.action = new TechniqueAction(this.game, this.card, {onSuccess: this.success, onFail: this.fail,
            combo: () => true, handler: () => true});
        this.context = this.action.createContext(this.player);
        this.dude = new DudeCard(this.player, {type_code: 'dude', rank: 15});
        this.dude.getKungFuRating = () => 3; this.dude.isParticipating = () => true;
    });

    it('keeps raw combo eligibility and skips execution when the performer was cancelled', function(this: Fixture) {
        this.context.comboNumber = 2;
        expect(this.action.canBePerformed(this.context)).toBe(2);
        expect(this.game.getAvailableKfDudes).not.toHaveBeenCalled();
        this.action.executeHandler(this.context);
        expect(this.player.pullForKungFu).not.toHaveBeenCalled();
    });

    it('caps difficulty and preserves the context while marking success and failure before callbacks', function(this: Fixture) {
        // Supply raw values at the technique boundary, before the card's own value clamp.
        const value = spyOnProperty(this.dude, 'value', 'get').and.returnValue(15);
        this.context.kfDude = this.dude;
        this.action.executeHandler(this.context);
        const args = this.player.pullForKungFu.calls.mostRecent().args;
        expect(args[0]).toBe(13);
        expect(args[1].pullingDude).toBe(this.dude);
        expect(args[1].source).toBe(this.card);
        expect(args[2]).toBe(this.context);
        this.context.pull = {pulledValue: 4, pulledSuit: 'spades', pulledCard: this.card};
        args[1].successHandler(this.context);
        expect(defined(this.context.pull).isSuccessful).toBe(true);
        expect(this.success).toHaveBeenCalledWith(this.context);
        args[1].failHandler(this.context);
        expect(this.context.pull.isSuccessful).toBe(false);
        expect(this.fail).toHaveBeenCalledWith(this.context);
        value.and.returnValue(null);
        this.action.executeHandler(this.context);
        expect(this.context.difficulty).toBeNull();
    });

    it('selects the sole eligible performer and keeps chosen performer options until explicitly reset', function(this: Fixture) {
        this.game.getAvailableKfDudes.and.returnValue([this.dude]);
        expect(this.action.resolveTargets(this.context)).toEqual([]);
        expect(this.context.kfDude).toBe(this.dude);
        expect(this.game.promptForSelect).not.toHaveBeenCalled();
        this.action.options.kfDude = this.dude;
        this.action.resetKfOptions();
        expect(this.action.options.kfDude).toBeNull();
        expect(this.context.kfDude).toBe(this.dude);
    });

    it('retains performer selection cancellation on the same ability', function(this: Fixture) {
        const other = new DudeCard(this.player, {type_code: 'dude'});
        this.game.getAvailableKfDudes.and.returnValue([this.dude, other]);
        this.action.resolveTargets(this.context);
        const prompt = this.game.promptForSelect.calls.mostRecent().args[1] as Parameters<Game['promptForSelect']>[1];
        expect(prompt.context).toBe(this.context);
        expect(defined(prompt.onSelect)(this.player, this.dude)).toBe(true);
        expect(this.context.kfDude).toBe(this.dude);
        defined(prompt.onCancel)(this.player);
        expect(defined(this.context.ability).cancelled).toBe(true);
    });

    it('increments the combo and retains the legacy unscripted-card pull identity', function(this: Fixture) {
        this.context.kfDude = this.dude;
        this.action.performCombo(this.context);
        const combo = this.game.promptForYesNo.calls.mostRecent().args[1] as Parameters<Game['promptForYesNo']>[1];
        expect(combo.title).toBe('Do you want to combo (1)?');
        defined(combo.onYes)(this.player);
        const card = cardFixture(this.player); card.isScripted = () => false;
        const select = this.game.promptForSelect.calls.mostRecent().args[1] as Parameters<Game['promptForSelect']>[1];
        defined(select.onSelect)(this.player, card);
        expect(this.context.comboNumber).toBe(1);
        expect(this.player.moveCard).toHaveBeenCalledWith(card, 'being played');
        expect(this.player.unscriptedCardPlayed).toBe(card);
        expect(defined(this.player.unscriptedPull).pullingDude).toBe(card);
    });
});
