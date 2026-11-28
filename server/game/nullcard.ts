import type {NullController} from './types/cardText.js';
import type DrawCard = require('./drawcard.js');

class NullCard {
    declare readonly uuid?: string;
    owner: NullController;
    constructor() {
        this.owner = {
            id: 'game',
            equals: () => false
        };
    }
    
    get controller(): NullController {
        return {
            id: 'game',
            equals: () => false
        };
    }

    isUnique(..._args: unknown[]) {
        return false;
    }

    isToken(..._args: unknown[]) {
        return false;
    }

    isPublic(..._args: unknown[]) {
        return false;
    }

    isPrivate(..._args: unknown[]) {
        return false;
    }

    isCore(..._args: unknown[]) {
        return false;
    }

    hasKeyword(..._args: unknown[]) {
        return false;
    }

    hasOneOfKeywords(..._args: unknown[]) {
        return false;
    }

    hasAllOfKeywords(..._args: unknown[]) {
        return false;
    }

    getType(..._args: unknown[]): string | undefined {
        return '';
    }

    getPrintedStat(..._args: unknown[]): string | number | null | undefined {
        return null;
    }

    getGrit(..._args: unknown[]): number | null | undefined {
        return null;
    }

    isLocationCard(..._args: unknown[]) {
        return false;
    }

    isParticipating(..._args: unknown[]): boolean | null | undefined {
        return false;
    }

    isOpposing(..._args: unknown[]): boolean | null | undefined {
        return false;
    }

    isOutOfTown(..._args: unknown[]) {
        return false;
    }

    isInTownSquare(..._args: unknown[]): boolean | null | undefined {
        return false;
    }

    isAtHome(..._args: unknown[]): boolean | null | undefined {
        return false;
    }

    isAtDeed(..._args: unknown[]) {
        return false;
    }

    isInSameLocation(..._args: unknown[]): boolean | null | undefined {
        return false;
    }

    isInControlledLocation(..._args: unknown[]): boolean | null | undefined {
        return false;
    }

    isInOpponentsHome(..._args: unknown[]): boolean | null | undefined {
        return false;
    }

    isInShootoutLocation(..._args: unknown[]) {
        return false;
    }    

    allowGameAction(..._args: unknown[]) {
        return true;
    }

    isAdjacent(..._args: unknown[]): boolean | null | undefined {
        return false;
    }

    adjacentLocations(..._args: unknown[]): unknown[] {
        return [];
    }

    isNearby(..._args: unknown[]): boolean | null | undefined {
        return false;
    }

    isWanted(..._args: unknown[]) {
        return false;
    }
    
    hasAttachmentWithKeywords(..._args: unknown[]) {
        return false;
    }

    hasAttachment(..._args: unknown[]) {
        return false;
    }

    hasHorse(..._args: unknown[]) {
        return false;
    }

    hasWeapon(..._args: unknown[]) {
        return false;
    }

    hasAttire(..._args: unknown[]) {
        return false;
    }    

    hasSidekick(..._args: unknown[]) {
        return false;
    }    

    canBeCalledOut(..._args: unknown[]) {
        return false;
    }

    canAttach(..._args: unknown[]): boolean | DrawCard | null | undefined {
        return false;
    }

    isStud(..._args: unknown[]) {
        return false;
    }

    isDraw(..._args: unknown[]) {
        return false;
    }

    isSkilled(..._args: unknown[]) {
        return false;
    }

    isGadget(..._args: unknown[]) {
        return false;
    }

    isSpell(..._args: unknown[]) {
        return false;
    }

    isSpellcaster(..._args: unknown[]) {
        return false;
    }

    isHex(..._args: unknown[]) {
        return false;
    }

    isSpirit(..._args: unknown[]) {
        return false;
    }

    isMiracle(..._args: unknown[]) {
        return false;
    }

    isTotem(..._args: unknown[]) {
        return false;
    }

    isTaoTechnique(..._args: unknown[]) {
        return false;
    }

    belongsToGang(..._args: unknown[]) {
        return false;
    }    

    equals(..._args: unknown[]): boolean | null | undefined {
        return false;
    }
}

export = NullCard;
