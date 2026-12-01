import NullCard = require('../../server/game/nullcard.js');
import NullLocation = require('../../server/game/nulllocation.js');
import CardTextDefinition = require('../../server/game/CardTextDefinition.js');
import type {TextDefinitionAction, TextDefinitionCard} from '../../server/game/types/cardText.js';

interface Properties {title: string; handler(context: {round: number}): boolean}
interface Action extends TextDefinitionAction {cost: number}
declare const card: TextDefinitionCard<Properties, Action>;
const definition = new CardTextDefinition<Properties, Action>();
definition.action({title: 'First', handler: context => context.round > 0});
definition.apply(card);
const cost: number = definition.actions[0].cost;
void cost;
// @ts-expect-error Definitions retain their property schema.
definition.action({title: 3, handler: () => true});
// @ts-expect-error Applied cards must create the expected action type.
definition.apply({location: 'play area', action: () => 'invalid', abilities: {actions: []}});
const occupants: {uuid: string}[] = new NullLocation<{uuid: string}>().getDudes();
const stat: string | number | null | undefined = new NullCard().getPrintedStat('bullets');
void [occupants, stat];
