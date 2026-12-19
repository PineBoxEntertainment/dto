import type { ClientSocket, ClientLifecycleEvents, ServerToClientEvents } from '../contracts/socket';
import type { ManagedSocket, ManagerEvents } from '../contracts/transport';

type IncomingEvents = ServerToClientEvents & ClientLifecycleEvents;
const owners = new WeakMap<ClientSocket, () => void>();

// Each connection owns its exact socket/manager listeners. Dispose them before
// disconnecting so a retiring connection cannot overwrite its replacement.
export function ownConnection(socket: ManagedSocket) {
    const removals: (() => void)[] = [];
    owners.set(socket, () => {
        for(const remove of removals) {
            remove();
        }
        removals.length = 0;
    });
    return {
        on<Event extends keyof IncomingEvents>(event: Event, listener: IncomingEvents[Event]) {
            socket.on(event, listener);
            removals.push(() => socket.off(event, listener));
        },
        onManager<Event extends keyof ManagerEvents>(event: Event, listener: ManagerEvents[Event]) {
            socket.io.on(event, listener);
            removals.push(() => socket.io.off(event, listener));
        }
    };
}

export function closeClientSocket(socket: ClientSocket | undefined): void {
    if(!socket) {
        return;
    }
    owners.get(socket)?.();
    owners.delete(socket);
    socket.disconnect();
}
