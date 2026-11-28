import DudeCard = require('../../server/game/dudecard.js');
import Search = require('../../server/game/GameActions/Search.js');
import Reveal = require('../../server/game/GameActions/RevealTopCards.js');
import Look = require('../../server/game/GameActions/LookAtDeck.js');
import type { SearchContext, SearchPlayer, SearchCard } from '../../server/game/types/searchActions.js';

interface Context extends SearchContext {discount: number}
export function checkSearch(context: Context, player: SearchPlayer, card: SearchCard): void {
    const search = new Search<Context>({
        location: 'discard pile', numToSelect: 1,
        match: {condition: (card, context) => (card instanceof DudeCard ? card.bounty : 0) > context.discount},
        handler: (cards, context) => context.game.addMessage('Found {0}', cards)
    });
    search.createEvent({context}).thenExecute(event => event.searchedPlayer.searchDrawDeck(1));
    const revealed = Reveal.createEvent({player, context, amount: 2, properties: {onSelect: (player, cards) => player.searchDrawDeck(1).includes(card) && !!cards}});
    const topCards: SearchCard[] = revealed.topCards;
    Look.createEvent({player, lookingAt: player, context}).thenExecute(event => event.topCards?.length);
    // @ts-expect-error Search callbacks keep their declared context.
    new Search<Context>({message: context => context.missing});
    // @ts-expect-error Search locations come from the engine.
    new Search({location: 'mars'});
    // @ts-expect-error Select counts are numeric.
    Reveal.createEvent({player, context, properties: {numCards: 'two'}});
    void topCards;
}
