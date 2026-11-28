import assert = require('node:assert/strict');
import {getOrigin} from '../support/harness.js';

export interface ApiResult {success: boolean; message?: string; requireActivation?: boolean}
export async function postToEndpoint(endpoint: string, params: Record<string, unknown>): Promise<ApiResult> {
    assert.match(endpoint, /^\/?account\/(register|activate)$/);
    const response = await fetch(`${getOrigin()}/api/${endpoint.replace(/^\//, '')}`, {
        method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(params),
        signal: AbortSignal.timeout(5000)
    });
    const value: unknown = await response.json();
    assert.ok(typeof value === 'object' && value !== null && 'success' in value && typeof value.success === 'boolean');
    if('message' in value) {
        assert.equal(typeof value.message, 'string');
    }
    if('requireActivation' in value) {
        assert.equal(typeof value.requireActivation, 'boolean');
    }
    return value as ApiResult;
}
