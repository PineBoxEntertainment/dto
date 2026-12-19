import TimeLimit = require('../../server/game/timeLimit.js');
import ReactTimer = require('../../server/game/gamesteps/ReactTimer.js');
import Titles = require('../../server/game/gamesteps/TriggeredAbilityWindowTitles.js');
import type {TimeLimitGame, ReactableEvent, ReactionTimerPlayer} from '../../server/game/types/timers.js';

declare const game: TimeLimitGame;
const limit = new TimeLimit(game);
limit.initialiseTimeLimit('whenFirstLowballRevealed', '25');
// @ts-expect-error Start events are named explicitly.
limit.initialiseTimeLimit('afterUpkeep', 25);
declare const event: ReactableEvent;
declare const player: ReactionTimerPlayer<ReactableEvent>;
const enabled: boolean = new ReactTimer(event, 'reaction').isEnabled(player);
const title: string = Titles.getTitle('reaction', {name: 'onCardEntersPlay', card: {title: 'Jake'}});
void [enabled, title];
// @ts-expect-error A known title event requires its named payload.
Titles.getTitle<'onCardEntersPlay'>('reaction', {name: 'onCardEntersPlay'});
