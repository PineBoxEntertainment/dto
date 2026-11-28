import type { OfficialRestrictedFormat, OfficialRestrictedVersion } from '../types/services.js';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
    return Array.isArray(value) && value.every((item: unknown) => typeof item === 'string');
}

function isFormat(value: unknown): value is OfficialRestrictedFormat {
    return isRecord(value) && typeof value.name === 'string' && isStringArray(value.restricted)
        && (value.restrictedFrom === undefined || typeof value.restrictedFrom === 'string')
        && (value.restrictedUpTo === undefined || typeof value.restrictedUpTo === 'string')
        && (value.restrictedExceptions === undefined || isStringArray(value.restrictedExceptions));
}

function isVersion(value: unknown): value is OfficialRestrictedVersion {
    return isRecord(value)
        && typeof value.version === 'string' && typeof value.issuer === 'string'
        && typeof value.cardSet === 'string' && typeof value.code === 'string' && typeof value.date === 'string'
        && isStringArray(value.bannedCards)
        && Array.isArray(value.formats) && value.formats.every(isFormat)
        && (value.default === undefined || typeof value.default === 'boolean');
}

export function parseOfficialVersions(value: unknown): OfficialRestrictedVersion[] {
    if(!Array.isArray(value) || !value.every(isVersion)) {
        throw new Error('Invalid official restricted-list data');
    }

    // Retain extra fields from the source file; validation must not rewrite it.
    return value;
}
