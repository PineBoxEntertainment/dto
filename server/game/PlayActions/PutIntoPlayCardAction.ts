import NullEvent = require('../NullEvent.js');
import type { PlayTarget, StandardPlayContext, StandardPlayProperties, StandardPlayCallback } from '../types/standardPlay.js';
import type Player = require('../player.js');
import type Game = require('../game.js');
import type DrawCard = require('../drawcard.js');
import BaseAbility = require('../baseability.js');
import PlayingTypes = require('../Constants/PlayingTypes.js');
import Costs = require('../costs.js');
import GameActions = require('../GameActions/index.js');
import SingleCostReducer = require('../singlecostreducer.js');

class PutIntoPlayCardAction extends BaseAbility<PlayTarget, Player, StandardPlayContext> {
    properties: StandardPlayProperties;
    playType: StandardPlayProperties['playType'];
    reduceAmount: number | undefined;
    callback: StandardPlayCallback | undefined;
    declare costReducer?: SingleCostReducer<DrawCard, StandardPlayContext, Game, null, Player>;

    constructor(properties: StandardPlayProperties = { playType: PlayingTypes.Ability, abilitySourceType: 'card', targetLocationUuid: '' }, callback?: StandardPlayCallback) {
        super({
            abilitySourceType: properties.abilitySourceType,
            cost: [
                Costs.payReduceableGRCost(properties.playType)
            ],
            target: properties.targetProperties
        });
        this.properties = properties;
        // TODO needs to be refactored to change all to playingType
        this.properties.playingType = properties.playType;
        this.playType = properties.playType;
        this.reduceAmount = properties.reduceAmount;
        this.callback = callback;
    }

    isAction() {
        return false;
    }

    meetsRequirements(context: StandardPlayContext) {
        if(!super.meetsRequirements(context)) {
            return false;
        }
        const { player, source } = context;

        return (
            source.getType() !== 'action' &&
            player.isCardInPlayableLocation(source, this.playType) &&
            player.canPutIntoPlay(source, { playingType: this.playType, context })
        );
    }

    resolveCosts(context: StandardPlayContext) {
        const { game, player, source } = context;
        if(this.reduceAmount) {
            this.costReducer = new SingleCostReducer(game, player, null, {
                card: source,
                amount: this.reduceAmount,
                minimum: this.properties.minimum,
                playingTypes: PlayingTypes.Any
            });
            if(!this.costReducer) {
                throw new TypeError('Play cost reducer was not initialized');
            }
            player.addCostReducer(this.costReducer);
        }
        context.targetParent = this.properties.targetParent;
        const resolvedCosts = super.resolveCosts(context);
        if(this.costReducer && resolvedCosts.some(resolvedCost => !resolvedCost.value)) {
            player.removeCostReducer(this.costReducer);
        }
        return resolvedCosts;
    }

    executeHandler(context: StandardPlayContext) {
        const { game, player, source } = context;
        game.resolveGameAction(GameActions.putIntoPlay({
            player: player,
            card: source,
            params: Object.assign(this.properties, { context: context })
        })).thenExecute(event => {
            if(event instanceof NullEvent) {
                return;
            }
            if(this.costReducer) {
                event.player.removeCostReducer(this.costReducer);
            }
        }).thenExecute(event => {
            if(event instanceof NullEvent) {
                return;
            }
            if(this.callback) {
                this.callback(event);
            }
        });
    }

    playTypePlayed() {
        return this.playType;
    }
}

export = PutIntoPlayCardAction;
