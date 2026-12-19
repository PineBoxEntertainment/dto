import {TownSquareUUID} from './Constants/index.js';
import type {BoardGame, BoardDude, AdjacencyLocation} from './types/board.js';
import NullCard = require('./nullcard.js');
import type DrawCard = require('./drawcard.js');
import type Player = require('./player.js');
import type Spectator = require('./spectator.js');
import type AnonymousSpectator = require('./anonymousspectator.js');

class TownsquareCard<Dude extends BoardDude = BoardDude, Game extends BoardGame<Dude> = BoardGame<Dude>> extends NullCard {
    game: Game;
    title: string;
    uuid: string;
    location: 'play area';
    gamelocation: string;
    attachments: DrawCard[] = [];
    controlSources = new Set<string>();
    readonly booted = false;
    declare shootoutStatus?: (typeof import('./Constants/ShootoutStatuses.js'))[keyof typeof import('./Constants/ShootoutStatuses.js')];
    declare gameLocationObject?: AdjacencyLocation | null;
    constructor(game: Game) {
        super();
        this.game = game;
        this.title = 'Town Square';
        this.uuid = TownSquareUUID;
        this.location = 'play area';
        this.gamelocation = 'townsquare';
    }

    getType() {
        return 'townsquare';
    }

    getGameElementType(): 'card' {
        return 'card';
    }

    get controllable() {
        return this.controlSources.size > 0;
    }

    get control() {
        return this.controllable ? 1 : 0;
    }

    get controller() {
        return this.game.townsquare.determineController?.() || this.owner;
    }

    cannotAttachCards() {
        return false;
    }

    canAttachTotems() {
        return false;
    }

    removeAttachment(attachment: DrawCard | null | undefined) {
        if(attachment && this.attachments.includes(attachment)) {
            this.attachments = this.attachments.filter(card => card !== attachment);
            attachment.parent = undefined;
        }
    }

    addAdjacencyLocations(locations: AdjacencyLocation[], source: unknown, type: string) {
        for(const location of locations) {
            if(location.uuid !== this.uuid) {
                this.game.townsquare.attach(location.uuid, source, type);
                location.attach(this.uuid, source, type);
            }
        }
    }

    removeAdjacencyLocations(locations: AdjacencyLocation[], source: unknown, type: string) {
        for(const location of locations) {
            if(location.uuid !== this.uuid) {
                this.game.townsquare.detach(location.uuid, source, type);
                location.detach(this.uuid, source, type);
            }
        }
    }

    getState(viewer: Player | Spectator | AnonymousSpectator) {
        const controller = this.controller;
        return {
            uuid: 'townsquare' as const,
            name: 'Town Square' as const,
            controllable: this.controllable,
            control: this.control,
            controller: 'name' in controller && typeof controller.name === 'string' ? { id: controller.id, name: controller.name } : null,
            attachments: this.attachments.map(card => card.getSummary(viewer))
        };
    }

    getGameLocation() {
        return this.game.townsquare;
    }

    isAdjacent(targetUuid: string) {
        return this.game.townsquare.isAdjacent(targetUuid);
    }

    isNearby(targetUuid: string) {
        return this.gamelocation === targetUuid || this.isAdjacent(targetUuid);
    }

    isOutOfTown() {
        return false;
    }

    isPublic() {
        return true;
    }

    isPrivate() {
        return false;
    }

    isLocationCard() {
        return true;
    }

    adjacentLocations() {
        return this.game.filterCardsInPlay(card => card.isLocationCard() && this.isAdjacent(card.uuid))
            .map(card => card.getGameLocation());
    }

    getShortSummary() {
        return {
            code: 'townsquare',
            title: 'Town Square',
            type: 'townsquare'
        };
    }
}

export = TownsquareCard;
