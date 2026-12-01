import type {Reply} from 'pmx';

interface LobbyMonitor {
    getStatus(): object;
    debugDump(): object;
    disableNode(name: string): boolean;
    enableNode(name: string): boolean;
}
interface GameMonitor {debugDump(): object}
type ActionRegistrar = Pick<typeof import('pmx'), 'action'>;

export function registerLobbyActions(lobby: LobbyMonitor, monitor: ActionRegistrar): void {
    monitor.action('status', reply => {
        reply(lobby.getStatus());
    });
    monitor.action('disable', (parameter: unknown, reply: Reply) => {
        if(typeof parameter !== 'string' || !parameter) {
            reply({error: 'Need to specify node to disable'});
            return;
        }
        reply({success: lobby.disableNode(parameter)});
    });
    monitor.action('enable', (parameter: unknown, reply: Reply) => {
        if(typeof parameter !== 'string' || !parameter) {
            reply({error: 'Need to specify node to enable'});
            return;
        }
        reply({success: lobby.enableNode(parameter)});
    });
    registerGameActions(lobby, monitor);
}

export function registerGameActions(server: GameMonitor, monitor: ActionRegistrar): void {
    monitor.action('debug', reply => {
        reply(server.debugDump());
    });
}
