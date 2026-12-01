import logger = require('../../server/log.js');
import type {TransformableInfo} from 'logform';

describe('Runtime log formatting', () => {
    function format(info: TransformableInfo): string {
        Reflect.set(info, Symbol.for('level'), info.level);
        const result = logger.format.transform(info, logger.format.options);
        if(typeof result !== 'object' || result === null) {
            throw new Error('Log formatter unexpectedly dropped a record');
        }
        const message: unknown = Reflect.get(result, Symbol.for('message'));
        if(typeof message !== 'string') {
            throw new Error('Log formatter did not produce a message');
        }
        return message;
    }

    it('preserves interpolated disconnect details and adds a timestamp', () => {
        const message = format({level: 'info', message: 'user \'example\' disconnected from the lobby: transport close'});
        expect(message).toContain('user \'example\' disconnected from the lobby: transport close');
        expect(message).toContain('"timestamp":');
    });

    it('preserves Error messages and their original stack traces', () => {
        const error = Object.assign(new Error('runtime fixture failure'), {level: 'error'});
        const message = format(error);
        expect(message).toContain('runtime fixture failure'); expect(message).toContain('"stack":');
        expect(message).toContain('log.spec.');
    });
});
