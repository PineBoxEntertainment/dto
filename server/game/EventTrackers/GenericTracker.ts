interface TrackerEmitter<Event> { on(name: string, handler: (event: Event) => void): unknown }
class GenericTracker<Event = unknown> {
    events: Event[];
    eventCondition: (event: Event) => unknown;
    static forPhase<Event>(game: TrackerEmitter<Event>, startingEvent: string, eventCondition: (event: Event) => unknown = () => true) {
        return new GenericTracker(game, startingEvent, 'onPhaseEnded', eventCondition);
    }

    static forRound<Event>(game: TrackerEmitter<Event>, startingEvent: string, eventCondition: (event: Event) => unknown = () => true) {
        return new GenericTracker(game, startingEvent, 'onRoundEnded', eventCondition);
    }

    constructor(game: TrackerEmitter<Event>, startingEvent: string, endingEvent: string, eventCondition: (event: Event) => unknown = () => true) {
        this.events = [];
        this.eventCondition = eventCondition;

        game.on(startingEvent, event => this.trackEvent(event));
        game.on(endingEvent, () => this.clearEvents());
    }

    eventHappened(predicate: (event: Event) => unknown = () => true) {
        return this.events.some(event => predicate(event));
    }

    numberOfEventsHappened(predicate: (event: Event) => unknown = () => true) {
        return this.events.filter(event => predicate(event)).length;
    }

    trackEvent(event: Event) {
        if(this.eventCondition(event)) {
            this.events.push(event);
        }
    }

    clearEvents() {
        this.events = [];
    }
}

export = GenericTracker;
