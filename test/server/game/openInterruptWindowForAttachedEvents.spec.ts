import {game as gameFixture} from '../../helpers/fixtures.js';

import {eventSpy} from '../../helpers/eventSpy.js';

interface Fixture {
    game: Game;
    eventSpy: ReturnType<typeof eventSpy>;
    attachedEvent1: ReturnType<typeof eventSpy>;
    attachedEvent2: ReturnType<typeof eventSpy>;
}
import Game = require('../../../server/game/game');

describe('Game', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = gameFixture({name: 'Test Game'});

        this.eventSpy = eventSpy('event');
        this.eventSpy.getConcurrentEvents.and.returnValue([this.eventSpy]);

        spyOn(this.game, 'queueStep');
    });

    describe('openWindowForAttachedEvents()', function(this: Fixture) {
        describe('when the event has no attached events', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.eventSpy.attachedEvents = [];
                this.game.openReactionBeforeWindowForAttachedEvents(this.eventSpy);
            });

            it('should not open a reaction (before) window', function(this: Fixture) {
                expect(this.game.queueStep).not.toHaveBeenCalled();
            });
        });

        describe('when the event has attached events', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.attachedEvent1 = eventSpy('attached event');
                this.attachedEvent2 = eventSpy('attached event');
                this.eventSpy.attachedEvents = [this.attachedEvent1, this.attachedEvent2];
                this.game.openReactionBeforeWindowForAttachedEvents(this.eventSpy);
            });

            it('should clear the attached events from the initial event', function(this: Fixture) {
                expect(this.eventSpy.clearAttachedEvents).toHaveBeenCalled();
            });

            it('should open an reaction(before) window', function(this: Fixture) {
                const ReactionBeforeWindow = require('../../../server/game/gamesteps/ReactionBeforeWindow');
                expect(this.game.queueStep).toHaveBeenCalledWith(jasmine.any(ReactionBeforeWindow));
            });

            it('should create an event grouping the attached events', function(this: Fixture) {
                expect(this.game.queueStep).toHaveBeenCalledWith(jasmine.objectContaining({
                    event: jasmine.objectContaining({
                        childEvents: [
                            this.attachedEvent1,
                            this.attachedEvent2
                        ]
                    })
                }));
            });
        });
    });
});
