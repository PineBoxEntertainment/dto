import type {ParameterAction, SimpleAction, Reply} from 'pmx';
import {registerLobbyActions, registerGameActions} from '../../server/monitoring.js';

function recorder() {
    const actions = new Map<string, SimpleAction | ParameterAction>();
    const monitor = {action(name: string, handler: SimpleAction | ParameterAction) {
        actions.set(name, handler);
    }};
    return {monitor, actions, invoke(name: string, ...args: unknown[]) {
        const action = actions.get(name);
        if(!action) {
            throw new Error(`Unregistered monitoring action ${name}`);
        }
        // PMX dispatches these heterogeneous callbacks by their recorded arity.
        Reflect.apply(action, undefined, args);
    }};
}

describe('Runtime monitoring actions', () => {
    function fixture() {
        const status = [{identity: 'worker'}], dump = {games: [], gameCount: 0};
        const lobby = {getStatus: () => status, debugDump: () => dump,
            disableNode: jasmine.createSpy('disableNode').and.callFake((name: string) => name === 'worker'),
            enableNode: jasmine.createSpy('enableNode').and.callFake((name: string) => name === 'worker')};
        const recorded = recorder(); registerLobbyActions(lobby, recorded.monitor);
        return {...recorded, lobby, status, dump};
    }

    it('preserves registration order and the PMX callback arities', () => {
        const {actions} = fixture();
        expect([...actions.keys()]).toEqual(['status', 'disable', 'enable', 'debug']);
        expect([...actions.values()].map(action => action.length)).toEqual([1, 2, 2, 1]);
    });

    it('replies with the original status and debug objects', () => {
        const {invoke, status, dump} = fixture(), replies: object[] = [];
        const reply: Reply = result => {
            replies.push(result);
        };
        invoke('status', reply); invoke('debug', reply);
        expect(replies[0]).toBe(status); expect(replies[1]).toBe(dump);
    });

    for(const name of ['disable', 'enable'] as const) {
        it(`preserves ${name} replies for existing and absent workers`, () => {
            const {invoke, lobby} = fixture(), reply = jasmine.createSpy('reply');
            invoke(name, 'worker', reply); expect(reply).toHaveBeenCalledWith({success: true});
            invoke(name, 'absent', reply); expect(reply).toHaveBeenCalledWith({success: false});
            expect(lobby[name === 'disable' ? 'disableNode' : 'enableNode']).toHaveBeenCalledWith('worker');
        });

        it(`rejects missing or malformed ${name} node arguments without invoking the router`, () => {
            const {invoke, lobby} = fixture(), reply = jasmine.createSpy('reply');
            for(const invalid of [undefined, null, '', {}, [], false, 1]) {
                invoke(name, invalid, reply);
            }
            expect(reply.calls.count()).toBe(7); expect(reply).toHaveBeenCalledWith({error: `Need to specify node to ${name}`});
            expect(lobby.disableNode).not.toHaveBeenCalled(); expect(lobby.enableNode).not.toHaveBeenCalled();
        });
    }

    it('registers only the game-node debug action and preserves its reply identity', () => {
        const {monitor, actions, invoke} = recorder(), dump = {games: [], gameCount: 0}, reply = jasmine.createSpy('reply');
        registerGameActions({debugDump: () => dump}, monitor);
        expect([...actions.keys()]).toEqual(['debug']); expect(actions.get('debug')?.length).toBe(1);
        invoke('debug', reply); expect(reply.calls.first().args[0]).toBe(dump);
    });
});
