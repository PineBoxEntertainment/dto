import BaseArchetype = require('../../server/game/Solo/Archetypes/BaseArchetype.js');
import SoloPriorities = require('../../server/game/Solo/priorities.js');
import type Game = require('../../server/game/game.js');
import type Automaton = require('../../server/game/Solo/automaton.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type DudeCard = require('../../server/game/dudecard.js');

export function soloHelpers(game: Game, player: Automaton, card: DrawCard, dude: DudeCard) {
    const {Priorities} = SoloPriorities;
    const base = new BaseArchetype(game, player);
    const ordered: DudeCard[] = BaseArchetype.sortByPriority([dude], [Priorities.stud(), Priorities.highestBullets()]);
    const discarded: DrawCard[] = base.programmedReflex('discardFromHand')(2);
    const fleeing: DudeCard[] = base.programmedReflex('sendHome', {isFlee: true})([dude]);
    // @ts-expect-error Discard counts are numeric.
    base.programmedReflex('discardFromHand')('2');
    // @ts-expect-error Stud priorities require dudes.
    Priorities.stud()(card, card);
    // @ts-expect-error Move enumeration requires dudes as movers.
    BaseArchetype.getMovesWithoutBoot([card], [card]);
    return {ordered, discarded, fleeing};
}
