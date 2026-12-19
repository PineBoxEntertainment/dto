import monk from 'monk';
import GameService = require('./services/GameService.js');
import config = require('./config.js');

interface Stat { name: string; wins: number; losses: number }
interface StatsGame {
    players: { name: string; outfit: string | { title: string } }[];
    winner?: string;
}
export function calculateStats(games: StatsGame[]) {
    const rejected = { singlePlayer: 0, noWinner: 0 };
    const players = new Map<string, Stat>();
    const outfits = new Map<string, Stat>();
    function getStat(stats: Map<string, Stat>, name: string) {
        let stat = stats.get(name);
        if(!stat) {
            stat = { name, wins: 0, losses: 0 }; stats.set(name, stat);
        }
        return stat;
    }
    for(const game of games) {
        if(game.players.length !== 2) {
            rejected.singlePlayer++; continue;
        }
        if(!game.winner) {
            rejected.noWinner++; continue;
        }
        for(const player of game.players) {
            const outfit = typeof player.outfit === 'string' ? player.outfit : player.outfit.title;
            for(const stat of [getStat(players, player.name), getStat(outfits, outfit)]) {
                if(player.name === game.winner) {
                    stat.wins++;
                } else {
                    stat.losses++;
                }
            }
        }
    }
    const rate = (stat: Stat) => ({ ...stat, winRate: Math.round(stat.wins / (stat.wins + stat.losses) * 100) });
    const winners = [...players.values()].sort((a, b) => b.wins - a.wins).slice(0, 10);
    return {
        rejected, winners,
        winRates: winners.map(rate).sort((a, b) => b.winRate - a.winRate).slice(0, 10),
        outfitWinRates: [...outfits.values()].map(rate).sort((a, b) => b.winRate - a.winRate)
    };
}
export async function main(args = process.argv.slice(2)) {
    if(args.length < 2) {
        throw new Error('Must provide start and end date');
    }
    if(!config.dbPath) {
        throw new Error('Missing dbPath configuration');
    }
    const db = monk(config.dbPath);
    try {
        console.info('Running stats between', args[0], 'and', args[1]);
        const games = await new GameService(db).getAllGames(args[0], args[1]);
        console.info('' + games.length, 'total games');
        const stats = calculateStats(games);
        console.info('### Top 10\n\nName | Number of wins\n----|----------------');
        stats.winners.forEach(stat => console.info(stat.name, ' | ', stat.wins));
        console.info('### Top 10 by winrate\n\nName | Number of wins | Number of losses | Win Rate\n----|-------------|------------------|--------');
        stats.winRates.forEach(stat => console.info(stat.name, ' | ', stat.wins, ' | ', stat.losses, ' | ', stat.winRate + '%'));
        console.info('### outfit win rates\n\noutfit | Number of wins | Number of losses | Win Rate\n----|-------------|------------------|--------');
        stats.outfitWinRates.forEach(stat => console.info(stat.name, ' | ', stat.wins, ' | ', stat.losses, ' | ', stat.winRate + '%'));
        console.info(stats.rejected);
    } finally {
        await db.close();
    }
}
if(require.main === module) {
    main().catch((error: unknown) => {
        console.error(error); process.exitCode = 1;
    });
}
