import {spiedGame} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';
import {eventSpy} from '../../helpers/eventSpy.js';
import {reaction} from '../../helpers/reaction.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';

import SimpleStep = require('../../../server/game/gamesteps/simplestep.js');
interface Fixture {
    gameSpy: Game;
    eventSpy: ReturnType<typeof eventSpy>;
    eventWindow: EventWindow;
    anotherStep: WithSpies<SimpleStep, 'continue'>
}
import EventWindow = require('../../../server/game/gamesteps/eventwindow.js');

describe('EventWindow', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['openAbilityWindow', 'openReactionBeforeWindowForAttachedEvents']);
        this.gameSpy.beforeEventHandlers = {};
        this.eventSpy = eventSpy('event');
        this.eventSpy.attachedEvents = [];
        this.eventSpy.getConcurrentEvents.and.returnValue([]);
        this.eventWindow = new EventWindow(this.gameSpy, this.eventSpy);
    });

    describe('continue()', function(this: Fixture) {
        describe('during the normal flow', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.eventWindow.continue();
            });

            it('should emit all of the reaction events', function(this: Fixture) {
                expect(this.gameSpy.openAbilityWindow).toHaveBeenCalledWith({ abilityType: 'traitbeforereaction', event: this.eventSpy });
                expect(this.gameSpy.openAbilityWindow).toHaveBeenCalledWith({ abilityType: 'beforereaction', event: this.eventSpy });
                expect(this.eventSpy.emitTo).toHaveBeenCalledWith(this.gameSpy);
                expect(this.gameSpy.openAbilityWindow).toHaveBeenCalledWith({ abilityType: 'traitreaction', event: this.eventSpy });
                expect(this.gameSpy.openAbilityWindow).toHaveBeenCalledWith({ abilityType: 'reaction', event: this.eventSpy });
            });

            it('should call the handler', function(this: Fixture) {
                expect(this.eventSpy.executeHandler).toHaveBeenCalled();
            });
        });

        describe('when the event is cancelled', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.eventSpy.cancelled = true;
            });

            it('should not emit the post-cancel reaction events', function(this: Fixture) {
                this.eventWindow.continue();
                expect(this.gameSpy.openAbilityWindow).not.toHaveBeenCalledWith({ abilityType: 'traitbeforereaction', event: this.eventSpy });
                expect(this.gameSpy.openAbilityWindow).not.toHaveBeenCalledWith({ abilityType: 'beforereaction', event: this.eventSpy });
                expect(this.eventSpy.emitTo).not.toHaveBeenCalled();
                expect(this.gameSpy.openAbilityWindow).not.toHaveBeenCalledWith({ abilityType: 'traitreaction', event: this.eventSpy });
                expect(this.gameSpy.openAbilityWindow).not.toHaveBeenCalledWith({ abilityType: 'reaction', event: this.eventSpy });
            });

            it('should not call the handler', function(this: Fixture) {
                this.eventWindow.continue();
                expect(this.eventSpy.executeHandler).not.toHaveBeenCalled();
            });

            describe('and another step has been queued on the event', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.anotherStep = spyMethods(new SimpleStep(this.gameSpy, () => true), ['continue']);
                    this.eventWindow.queueStep(this.anotherStep);
                });

                it('should still call the step', function(this: Fixture) {
                    this.eventWindow.continue();
                    expect(this.anotherStep.continue).toHaveBeenCalled();
                });
            });
        });

        describe('when an event handler cancels the event', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.eventSpy.executeHandler.and.callFake(() => {
                    this.eventSpy.cancelled = true;
                });
                this.eventWindow.continue();
            });

            it('should emit all of the reactions(before) events', function(this: Fixture) {
                expect(this.gameSpy.openAbilityWindow).toHaveBeenCalledWith({ abilityType: 'traitbeforereaction', event: this.eventSpy });
                expect(this.gameSpy.openAbilityWindow).toHaveBeenCalledWith({ abilityType: 'beforereaction', event: this.eventSpy });
            });

            it('should not emit the post-cancel  events', function(this: Fixture) {
                expect(this.eventSpy.emitTo).not.toHaveBeenCalled();
                expect(this.gameSpy.openAbilityWindow).not.toHaveBeenCalledWith({ abilityType: 'traitreaction', event: this.eventSpy });
                expect(this.gameSpy.openAbilityWindow).not.toHaveBeenCalledWith({ abilityType: 'reaction', event: this.eventSpy });
            });
        });
    });
});
