import type { GameSummary } from '../../contracts/game';
export interface GameFilter { beginner: boolean; casual: boolean; competitive: boolean; solo: boolean; showOnlyNewGames: boolean }
export const defaultFilter: GameFilter = { beginner: true, casual: true, competitive: true, solo: false, showOnlyNewGames: false };
export function readGameFilter(raw: string | null): GameFilter {
    const filter = { ...defaultFilter };
    try {
        const value: unknown = JSON.parse(raw || '{}');
        if(value && typeof value === 'object') {
            for(const key of Object.keys(filter) as (keyof GameFilter)[]) {
                if(key in value) {
                    const field: unknown = Reflect.get(value, key);
                    if(typeof field === 'boolean') {
                        filter[key] = field;
                    }
                }
            }
        }
    } catch{ /* Ignore malformed saved preferences and use the defaults. */ }
    return filter;
}
export function matchesFilter(game: GameSummary, filter: GameFilter): boolean {
    if(filter.showOnlyNewGames && game.started) {
        return false;
    }
    const type = game.gameType;
    return (type === 'beginner' || type === 'casual' || type === 'competitive' || type === 'solo') && filter[type];
}
