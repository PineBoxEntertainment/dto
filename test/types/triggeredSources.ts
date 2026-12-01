import CardReaction = require('../../server/game/cardreaction.js');
import CardBeforeReaction = require('../../server/game/cardbeforereaction.js');
import CardTraitReaction = require('../../server/game/cardtraitreaction.js');
import JobAction = require('../../server/game/jobaction.js');
import SpellAction = require('../../server/game/spellaction.js');
import SpellReaction = require('../../server/game/spellreaction.js');
import SpellJobAction = require('../../server/game/spelljobaction.js');
import type {SelectableCard} from '../../server/game/types/selectors.js';
import type {JobCard, JobGame} from '../../server/game/types/jobs.js';
import type {ActionPlayer} from '../../server/game/types/cardActions.js';
import type {SpellCard, SpellPlayer} from '../../server/game/types/spells.js';
import type {TraitReactionCard, TriggerGame, AbilityTriggerEvent} from '../../server/game/types/triggeredAbilities.js';

type Physical = JobCard<Player> & TraitReactionCard<Player> & SpellCard & {kind: 'physical'; code: string};
type SourcePhysical = Physical & {sourceFlag: boolean};
interface Town extends SelectableCard {kind: 'townsquare'; title: string; location: string}
type Candidate = Physical | Town;
interface Player extends Omit<ActionPlayer<Candidate>, 'getOpponent'>, SpellPlayer<Candidate> {id: string; getOpponent(): Player}
interface Event extends AbilityTriggerEvent {name: 'onTest'; amount: number}
type Game = JobGame<Candidate, Player> & TriggerGame<Candidate, Player, Event> & {round: number};

export function checkTriggeredSources(game: Game, source: SourcePhysical, town: Town) {
    const properties = {when: {onTest: (event: Event) => event.amount > 0}, handler: () => true};
    const reaction = new CardReaction<Candidate, Player, Event, Game, 'mark', SourcePhysical>(game, source, {
        ...properties, handler: context => context.source.sourceFlag && context.event.amount > context.game.round,
        targets: {mark: {cardType: 'townsquare', cardCondition: card => card.kind === 'townsquare'}}
    });
    new CardBeforeReaction<Candidate, Player, Event, Game, 'mark', SourcePhysical>(game, source, properties);
    new CardTraitReaction<Candidate, Player, Event, Game, 'mark', SourcePhysical>(game, source, properties);
    const job = new JobAction<Candidate, Player, Game, 'mark', SourcePhysical>(game, source, {
        onSuccess: (result, context) => result.mark.kind === 'townsquare' && context?.source.sourceFlag,
        target: 'townsquare'
    });
    new SpellAction<Candidate, Player, Game, 'mark', SourcePhysical>(game, source, {onSuccess: context => context.source.sourceFlag});
    new SpellReaction<Candidate, Player, Event, Game, 'mark', SourcePhysical>(game, source, {
        ...properties, onSuccess: context => context.caster?.getType() === 'dude' && context.caster.code
    });
    new SpellJobAction<Candidate, Player, Game, 'mark', SourcePhysical>(game, source, {jobProperties: {onSuccess: result => result.mark.kind}});
    const context = reaction.createContext({name: 'onTest', amount: 1, cancelled: false, cancel() {}})[0];
    const code: string = context.source.code;
    // @ts-expect-error A physical non-dude source cannot serve as a spell caster.
    context.caster = source;
    context.costs.bootLeader = source;
    // @ts-expect-error A target-only town cannot provide a physical reaction source.
    new CardReaction<Candidate, Player, Event, Game, 'mark', SourcePhysical>(game, town, properties);
    // @ts-expect-error Target identities are separate from source-only fields.
    new JobAction<Candidate, Player, Game, 'mark', SourcePhysical>(game, source, {onSuccess: result => result.mark.sourceFlag});
    // @ts-expect-error Spell casters are candidates, independently of their physical source.
    new SpellAction<Candidate, Player, Game, 'mark', SourcePhysical>(game, source, {onSuccess: value => value.caster?.sourceFlag});
    // @ts-expect-error Reaction event payloads retain the declared event fields.
    new CardReaction<Candidate, Player, Event, Game, 'mark', SourcePhysical>(game, source, {when: {onTest: event => event.missing}});
    void [code, job];
}
