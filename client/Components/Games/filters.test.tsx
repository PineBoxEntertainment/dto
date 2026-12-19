import { defaultFilter, matchesFilter, readGameFilter } from './filters';
import type { GameSummary } from '../../contracts/game';
test.each(['broken{', 'null', 'false', '[]', '{"casual":"false","solo":42}'])('malformed saved game filters keep valid defaults: %s', raw => {
    expect(readGameFilter(raw)).toEqual(defaultFilter);
});
test('saved boolean filters and new-game-only filtering retain their meaning', () => {
    const filter = readGameFilter('{"casual":false,"solo":true,"showOnlyNewGames":true}');
    const game: GameSummary = { id: 'one', name: 'Test', owner: 'alice', createdAt: '', gameType: 'solo', players: {}, spectators: [] };
    expect(matchesFilter(game, filter)).toBe(true);
    expect(matchesFilter({ ...game, started: true }, filter)).toBe(false);
    expect(matchesFilter({ ...game, gameType: 'casual' }, filter)).toBe(false);
});
