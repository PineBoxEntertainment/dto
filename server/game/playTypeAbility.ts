import AbilityContext = require('./AbilityContext.js');
import BaseAbility = require('./baseability.js');
import type { SelectableCard } from './types/selectors.js';
import type { ChoosingPlayer } from './types/prompts.js';
import type { AbilityPlayType } from './types/resolution.js';
import type { ActionPlayType, TriggeringPlayer, PlayTypePlayer, PlayTypeGame, AbilityDefinitionProperties } from './types/abilityDefinitions.js';

const ActionPlayTypes: readonly ActionPlayType[] = ['any', 'noon', 'shootout', 'shootout:join', 'resolution', 'cheatin resolution'];
const AllowedTypesForPhase: Record<string, readonly ActionPlayType[] | undefined> = {
    'high noon': ['noon'],
    'shootout plays': ['shootout', 'shootout:join'],
    'shootout resolution': ['resolution', 'cheatin resolution'],
    'gambling': ['cheatin resolution']
};

type PlayContext<Card extends SelectableCard, Player extends Omit<ChoosingPlayer<Card>, 'getOpponent'> & {getOpponent(): Player} & PlayTypePlayer<Card>,
    Game extends PlayTypeGame<Card, Player>, Name extends string> = AbilityContext<Game, Player, Card,
        PlayTypeAbility<Card, Player, Game, Name>, Record<string, unknown>, Record<Name | 'target', Card>>;
type PlayProperties<Card extends SelectableCard, Player extends Omit<ChoosingPlayer<Card>, 'getOpponent'> & {getOpponent(): Player} & PlayTypePlayer<Card>,
    Game extends PlayTypeGame<Card, Player>, Name extends string> = AbilityDefinitionProperties<Card, Player, PlayContext<Card, Player, Game, Name>,
        BaseAbility<Card, Player, PlayContext<Card, Player, Game, Name>, Name>, Name> & {
            playType?: ActionPlayType | ActionPlayType[];
            triggeringPlayer?: TriggeringPlayer;
        };
interface DefaultPlayPlayer<Card> extends Omit<ChoosingPlayer<Card>, 'getOpponent'>, PlayTypePlayer<Card> {
    getOpponent(): DefaultPlayPlayer<Card>;
}

class PlayTypeAbility<Card extends SelectableCard = SelectableCard,
    Player extends Omit<ChoosingPlayer<Card>, 'getOpponent'> & {getOpponent(): Player} & PlayTypePlayer<Card> = DefaultPlayPlayer<Card>,
    Game extends PlayTypeGame<Card, Player> = PlayTypeGame<Card, Player>, Name extends string = string>
    extends BaseAbility<Card, Player, PlayContext<Card, Player, Game, Name>, Name> {
    game: Game;
    card: Card;
    triggeringPlayer: TriggeringPlayer;
    playType: 'any' | ActionPlayType[];
    constructor(game: Game, card: Card, properties: PlayProperties<Card, Player, Game, Name>) {
        super(properties);
        this.game = game;
        this.card = card;
        this.triggeringPlayer = properties.triggeringPlayer || 'controller';
        this.playType = this.buildPlayType(properties);
    }

    buildPlayType(properties: {playType?: ActionPlayType | ActionPlayType[]}): 'any' | ActionPlayType[] {
        if(!properties.playType) {
            return 'any';
        }
        let result = Array.isArray(properties.playType) ? properties.playType : [properties.playType];
        let errorType = result.find(type => !ActionPlayTypes.includes(type));
        if(errorType) {
            throw new Error(`'${errorType}' is not a valid 'playType' property`);
        }

        return result;
    }

    playTypePlayed(context?: {causedByPlayType?: AbilityPlayType}): AbilityPlayType | undefined {
        // "causedByPlayType" attribute is stored in the context when effect is created.
        // It is used because the returning the playType based on current Play Window 
        // can be incorrect (e.g. effect created by shootout action that is checked during resolution).
        if(context && context.causedByPlayType) {
            return context.causedByPlayType;
        }
        // if there is no causedByPlayType in the context (we are not checking for effect), 
        // return playType based on current Play Window.
        if(this.playType.includes('noon') && this.game.getCurrentPlayWindowName() === 'high noon') {
            return 'noon';
        } 
        if(this.playType.includes('shootout') && this.game.getCurrentPlayWindowName() === 'shootout plays') {
            return 'shootout';
        } 
        if(this.playType.includes('shootout:join') && this.game.getCurrentPlayWindowName() === 'shootout plays') {
            return 'shootout:join';
        }																												  
        if(this.playType.includes('resolution') && this.game.getCurrentPlayWindowName() === 'shootout resolution') {
            return 'resolution';
        } 
        if(this.playType.includes('cheatin resolution') && 
            (this.game.getCurrentPlayWindowName() === 'shootout resolution' || this.game.getCurrentPlayWindowName() === 'gambling')) {
            return 'cheatin resolution';
        } 
    }

    allowPlayer(player: Player) {
        return !player.isSpectator() && player.isAllowed(this.card, this.triggeringPlayer);
    }

    meetsRequirements(context: PlayContext<Card, Player, Game, Name>) {
        if(!super.meetsRequirements(context)) {
            return false;
        }

        if(!this.allowPlayer(context.player)) {
            return false;
        }

        if(this.playType !== 'any') {
            if(!this.game.currentPlayWindow) {
                return false;
            }
            let allowedTypes = AllowedTypesForPhase[this.game.getCurrentPlayWindowName()];
            if(!allowedTypes) {
                return false;
            }
            if(!this.playType.some(type => allowedTypes.includes(type))) {
                return false;
            }
        }
        
        return true;
    }

    createContext(player: Player): PlayContext<Card, Player, Game, Name> {
        return new AbilityContext<Game, Player, Card, PlayTypeAbility<Card, Player, Game, Name>, Record<string, unknown>, Record<Name | 'target', Card>>({
            ability: this,
            game: this.game,
            player: player,
            source: this.card,
            comboNumber: this.options && this.options.comboNumber
        });
    }
}

export = PlayTypeAbility;
