import Conditional = require('../../server/game/PropertyTypes/ReferenceConditionalSetProperty.js');
import Keywords = require('../../server/game/PropertyTypes/KeywordsProperty.js');
import CostReducer = require('../../server/game/costreducer.js');
import Restriction = require('../../server/game/cannotrestriction.js');
import type { ReducerGame } from '../../server/game/types/reducers.js';

export function checkPropertyContracts(game: ReducerGame): void {
    const property = new Conditional<{enabled: boolean}>();
    property.add('stud', {uuid: 'source'}, context => context.enabled);
    property.contains('stud', {enabled: true});
    // @ts-expect-error Conditions receive their declared context.
    property.contains('stud', {enabled: 1});
    const reducer = new CostReducer<{cost: number; title: string}, {discount: number}>(game, {}, {
        playingTypes: 'shoppin', amount: card => card.cost,
        match: (card, context) => card.title.length > 0 && context?.discount === 2
    });
    reducer.canReduce('shoppin', {cost: 4, title: 'deed'}, {discount: 2});
    // @ts-expect-error Playing types come from the engine constants.
    reducer.canReduce('marshal', {cost: 4, title: 'deed'});
    const restriction = new Restriction<{player: object; enabled: boolean}>('boot', 'noon', 'current', context => context.enabled);
    restriction.isMatch('boot', {player: {}, enabled: false}, {});
    const rating: number | null | undefined = new Keywords('Blessed 1').getSkillRating('blessed');
    void rating;
}
