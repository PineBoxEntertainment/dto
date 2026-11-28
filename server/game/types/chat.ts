import type {UserRole} from '../../types/user.js';

export interface ChatParticipant {
    name: string;
    user?: {role?: UserRole};
}

export interface ChatEntry {
    date: Date;
    message: string | unknown[] | {alert: {type: string; message: string | unknown[]}};
}

// Chat arguments can contain caller-defined fragments. Narrow only the fields
// used for formatting; retain unknown values for the legacy passthrough path.
function isFragmentRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && (typeof value === 'object' || typeof value === 'function');
}
export function fragmentRecord(value: unknown): Record<string, unknown> | undefined {
    if(isFragmentRecord(value)) {
        return value;
    }
    return undefined;
}
