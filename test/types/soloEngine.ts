import Automaton = require('../../server/game/Solo/automaton.js');
import type Game = require('../../server/game/game.js');
import type {UserDetails} from '../../server/types/user.js';
import type DrawCard = require('../../server/game/drawcard.js');
import type DudeCard = require('../../server/game/dudecard.js');

export function soloEngineContracts(game: Game, user: UserDetails, dude: DudeCard, card: DrawCard) {
    const automaton = new Automaton(game, user);
    const shooter: DudeCard | undefined = automaton.pickShooter([dude]);
    const ordered: DudeCard[] = automaton.orderByTargetPriority([dude], 'joinPosse');
    automaton.makeDrawHand(5, null);
    automaton.getCardsToDiscard(2, {discardExactly: true});
    // @ts-expect-error Shooters require dude capabilities.
    automaton.pickShooter([card]);
    // @ts-expect-error Discard quantities are numeric.
    automaton.getCardsToDiscard('2');
    // @ts-expect-error Pull steps require a known suit.
    automaton.decisionEngine.performPullSteps('Stars', 'high noon');
    return {shooter, ordered};
}
