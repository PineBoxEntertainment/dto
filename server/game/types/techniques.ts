import type Game = require('../game.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type DudeCard = require('../dudecard.js');
import type {CardActionContext, CardActionProperties} from './cardActions.js';

export type TechniqueTarget = DrawCard | TownsquareCard;
export type TechniqueContext = CardActionContext<TechniqueTarget, Player, Game, string, DrawCard>;
export interface PullInfo {
    pulledValue: DrawCard['value'];
    pulledSuit: DrawCard['suit'];
    pulledCard: DrawCard;
    pullBonus?: number;
    isSuccessful?: boolean;
    doNotHandlePulledCard?: boolean;
}
export type PerformedTechniqueContext = TechniqueContext & {kfDude: DudeCard};
export type TechniquePullContext = PerformedTechniqueContext & {pull: PullInfo};
export type TechniqueProperties = CardActionProperties<TechniqueTarget, Player, Game, string, DrawCard> & {
    onSuccess(context: TechniquePullContext): unknown;
    onFail?: (context: TechniquePullContext) => unknown;
    combo?: (context: PerformedTechniqueContext) => unknown;
};
