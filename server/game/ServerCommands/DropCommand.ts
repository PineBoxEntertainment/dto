import type Game = require('../game.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
import DudeCard = require('../dudecard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type {CardLocation} from '../types/gameActions.js';
import type {CardType} from '../../types/cards.js';
import type {StandardPlayContext} from '../types/standardPlay.js';
import type {CardActionProperties} from '../types/cardActions.js';
type Target = DrawCard | TownsquareCard;
const PublicLocations = new Set(['dead pile', 'discard pile', 'out of game', 'play area']);
import CardAction = require('../cardaction');
import PhaseNames = require('../Constants/PhaseNames');
import PlayingTypes = require('../Constants/PlayingTypes');
import GameActions = require('../GameActions');
import DiscardCard = require('../GameActions/DiscardCard');
import ChooseYesNoPrompt = require('../gamesteps/ChooseYesNoPrompt');
import StandardActions = require('../PlayActions/StandardActions');

class DropCommand {
    game: Game;
    player: Player;
    card: DrawCard;
    originalLocation: CardLocation | undefined;
    targetLocation: string;
    gamelocation: string | undefined;
    targetPlayer: Player | null | undefined;
    constructor(game: Game, player: Player, card: DrawCard, targetLocation: string, gamelocation?: string, targetPlayer?: Player | null) {
        this.game = game;
        this.player = player;
        this.card = card;
        this.originalLocation = card.location;
        this.targetLocation = targetLocation;
        this.gamelocation = gamelocation;
        this.targetPlayer = targetPlayer;
    }

    execute() {
        if(!this.game.isSolo()) {
            if(!this.card.controller.equals(this.player)) {
                return;
            }
            if(this.targetPlayer && !this.targetPlayer.equals(this.player)) {
                return;
            }
        }
        const actingPlayer = this.targetPlayer || this.player;
        const defaultContext = { game: this.game, player: actingPlayer };

        if(this.originalLocation === this.targetLocation) {
            if(this.card instanceof DudeCard && this.card.getType() === 'dude' && this.targetLocation === 'play area' &&
                this.card.gamelocation !== this.gamelocation) {
                const moveActionProps: CardActionProperties<Target, Player, Game, string, DrawCard> = {
                    title: 'Move',
                    abilitySourceType: 'game',
                    condition: () => this.game.currentPhase === PhaseNames.HighNoon && !this.card.booted,
                    target: {
                        cardCondition: {
                            location: 'play area',
                            controller: 'any',
                            condition: card => card.uuid === this.gamelocation
                        },
                        cardType: ['location'],
                        autoSelect: true
                    },
                    actionContext: { card: this.card, gameAction: 'moveDude' },
                    handler: context => {
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: requireDude(this.card),
                            targetUuid: requireTarget(context).uuid,
                            options: {
                                isCardEffect: false
                            }
                        }), context);
                    },
                    player: actingPlayer,
                    printed: false
                };
                if(this.gamelocation === this.game.townsquare.uuid) {
                    moveActionProps.target = 'townsquare';
                }
                this.game.resolveStandardAbility(new CardAction(this.game, this.card, moveActionProps), actingPlayer, this.card);
            }
            return;
        }

        if(!this.isValidDropCombination(actingPlayer)) {
            return;
        }

        if(this.originalLocation !== 'play area' && this.targetLocation === 'play area') {
            if(this.originalLocation === 'hand' && this.game.currentPhase !== 'setup') {
                this.game.queueStep(new ChooseYesNoPrompt(this.game, actingPlayer, {
                    title: 'Are you perfoming Shoppin\' play?',
                    onYes: () => {
                        this.game.resolveStandardAbility(StandardActions.shoppin(this.card, this.gamelocation), actingPlayer, this.card);
                    },
                    onNo: () => this.game.resolveGameAction(GameActions.putIntoPlay({
                        player: actingPlayer,
                        card: this.card,
                        params: {
                            playingType: PlayingTypes.Drop,
                            target: this.gamelocation
                        }
                    }), defaultContext)
                }));
            } else {
                this.game.resolveGameAction(GameActions.putIntoPlay({
                    player: actingPlayer,
                    card: this.card,
                    params: { playingType: PlayingTypes.Setup, target: this.gamelocation, force: true }
                }), defaultContext);
            }
        } else if(this.targetLocation === 'dead pile' && this.originalLocation === 'play area') {
            actingPlayer.aceCard(this.card, { force: true }, defaultContext);
        } else if(this.targetLocation === 'discard pile' && DiscardCard.allow({ card: this.card, force: true })) {
            actingPlayer.discardCard(this.card, { force: true }, defaultContext);
        } else {
            actingPlayer.moveCard(this.card, this.requirePileLocation());
        }

        if(this.game.currentPhase !== 'setup') {
            if(this.targetLocation === 'being played' && this.originalLocation === 'hand') {
                this.game.addAlert('warning', '{0} is playing {1}', actingPlayer, this.card);
                if(this.game.currentPlayWindow) {
                    actingPlayer.unscriptedCardPlayed = this.card;
                }
            } else {
                this.addGameMessage();
            }
        }
    }

    isValidDropCombination(player: Player) {
        const DrawDeckCardTypes: CardType[] = ['goods', 'dude', 'action', 'deed', 'spell', 'joker'];
        const AllowedTypesForPile: Partial<Record<CardLocation, CardType[]>> = {
            'being played': DrawDeckCardTypes,
            'dead pile': DrawDeckCardTypes,
            'discard pile': DrawDeckCardTypes,
            'draw deck': DrawDeckCardTypes,
            'hand': DrawDeckCardTypes,
            'draw hand': DrawDeckCardTypes,
            'out of game': DrawDeckCardTypes,
            'play area': ['goods', 'spell', 'dude', 'deed']
        };
        const AllowedTypesForTownSquare = ['goods', 'dude', 'spell'];

        const entry = Object.entries(AllowedTypesForPile).find(([location]) => location === this.targetLocation);
        const allowedTypes = entry?.[1];
        const type = this.card.getType();

        if(!allowedTypes || !type) {
            return false;
        }

        if(this.gamelocation === 'townsquare' && !AllowedTypesForTownSquare.includes(type)) {
            return false;
        }
        if(this.gamelocation !== undefined && ['street-left', 'street-right'].includes(this.gamelocation) && (this.card.getType() !== 'deed' || this.card.owner !== player)) {
            return false;
        }
        return allowedTypes.includes(type);
    }

    private requirePileLocation(): CardLocation {
        switch(this.targetLocation) {
            case 'being played': case 'dead pile': case 'discard pile': case 'draw deck':
            case 'hand': case 'draw hand': case 'out of game': case 'play area': return this.targetLocation;
            default: throw new TypeError('A drop requires a supported pile');
        }
    }

    addGameMessage() {
        const movedCard = this.isPublicMove() ? this.card : 'a card';
        const playerText = !this.targetPlayer || this.player === this.targetPlayer ? 'their' : `${this.targetPlayer.name}'s`;
        this.game.addAlert('danger', '{0} has moved {1} from {2} {3} to {2} {4}',
            this.player, movedCard, playerText, this.originalLocation, this.targetLocation);
    }

    isPublicMove() {
        return this.game.currentPhase !== 'setup' && ((this.originalLocation !== undefined && PublicLocations.has(this.originalLocation)) || PublicLocations.has(this.targetLocation));
    }
}

function requireDude(card: DrawCard): DudeCard {
    if(!(card instanceof DudeCard)) {
        throw new TypeError('A move requires a dude');
    }
    return card;
}
function requireTarget(context: StandardPlayContext): Target {
    if(!context.target || Array.isArray(context.target)) {
        throw new TypeError('A move requires one destination');
    }
    return context.target;
}
export = DropCommand;
