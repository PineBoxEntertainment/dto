import type {WindowTitlePayloads} from '../types/timers.js';

const EventToTitleFunc: {[Name in keyof WindowTitlePayloads]: (event: WindowTitlePayloads[Name]) => string} = {
    onAbilityResolutionStarted: event => `the use of ${event.ability.card.title} being declared`,
    onCardAbilityInitiated: event => `the effects of ${event.source.title}`,
    onCardEntersPlay: event => `${event.card.title} entering play`,
    onPhaseEnded: event => `${event.phase} phase ending`,
    onPhaseStarted: event => `${event.phase} phase starting`,
    onDudeJoinedPosse: event => `${event.card.title} joined posse`,
    onDudeJoiningPosse: event => `${event.card.title} joining posse`,
    onDudeMoved: event => {
        const location = event.card.game.findLocation(event.target);
        const locCardTitle = location ? ` to ${location.locationCard.title}` : '';
        return `${event.card.title} moving${locCardTitle}`;
    },
    onCardBountyAdded: event => `${event.card.title} getting bounty`,
    onDrawHandsRevealed: () => 'draw hands being revealed',
    onTargetsChosen: event => `targets being chosen by ${event.ability.card.title}`
};

const AbilityTypeToWord: Record<string, string | undefined> = {
    reaction: 'reaction',
    traitreaction: 'trait reaction',
    beforereaction: 'reaction'
};

const AbilityWindowTitles = {
    getTitle: function<Name extends string>(abilityType: string, event: {name: Name} & (Name extends keyof WindowTitlePayloads ? WindowTitlePayloads[Name] : object)) {
        return AbilityWindowTitles.getTitleRuntime(abilityType, event);
    },
    getTitleRuntime(abilityType: string, event: {name?: string} | undefined) {
        if(!event) {
            throw new TypeError('An ability window title requires a primary event');
        }
        const abilityWord = AbilityTypeToWord[abilityType] || abilityType;
        const titleFunc: unknown = event.name ? Reflect.get(EventToTitleFunc, event.name) : undefined;

        if(event.name === 'onSetupFinished' && abilityType === 'reaction') {
            return 'Choose Grifter to resolve';
        }

        if(['traitreaction'].includes(abilityType)) {
            if(typeof titleFunc === 'function') {
                return `Choose ${abilityWord} order for ${Reflect.apply(titleFunc, undefined, [event])}`;
            }

            return `Choose ${abilityWord} order`;
        }

        if(typeof titleFunc === 'function') {
            return `Any ${abilityWord}s to ${Reflect.apply(titleFunc, undefined, [event])}?`;
        }

        return `Any ${abilityWord}s?`;
    }
};

export = AbilityWindowTitles;
