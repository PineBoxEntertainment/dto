import type DrawCard = require('../drawcard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type Player = require('../player.js');
import type Game = require('../game.js');
import type TriggeredAbility = require('../triggeredability.js');
import type {ReactionContext, AbilityTriggerEvent} from './triggeredAbilities.js';
import type {EventNode, TriggeredAbilityType} from './events.js';
export type WindowAbility = TriggeredAbility<DrawCard | TownsquareCard, Player, AbilityTriggerEvent, Game, string, DrawCard>;
export type WindowContext = ReactionContext<DrawCard | TownsquareCard, Player, Game, AbilityTriggerEvent, string, DrawCard>;
export interface WindowProperties {event: EventNode; abilityType: TriggeredAbilityType}
export interface WindowChoice {id: string; player: Player; ability: WindowAbility; card: DrawCard; context: WindowContext}
export interface TargetingSummary {getShortSummary(): unknown}
export interface InitiatedPayload {targets: TargetingSummary[]; source: TargetingSummary}
export interface ChosenPayload {targets?: {getTargets(): unknown}; cards?: unknown; ability: {card: TargetingSummary}}
