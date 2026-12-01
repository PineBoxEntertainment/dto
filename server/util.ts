import request = require('request');
import type { NextFunction, RequestHandler } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import type { ApiReply, HttpRequest, HttpResponse } from './types/http.js';

export function escapeRegex(regex: string): string {
    return regex.replace(/[-[\]/{}()*+?.\\^$|]/g, '\\$&');
}

type TextOptions = request.CoreOptions & { encoding?: BufferEncoding; json?: false };
type BinaryOptions = request.CoreOptions & { encoding: null; json?: false };
export function httpRequest(url: string, options: BinaryOptions): Promise<Buffer>;
export function httpRequest(url: string, options?: TextOptions): Promise<string>;
export function httpRequest(url: string, options: TextOptions | BinaryOptions = {}): Promise<string | Buffer> {
    return new Promise((resolve, reject) => {
        request(url, options, (err: unknown, _res, body: unknown) => {
            if(err) {
                return reject(err);
            }
            if(options.encoding === null ? Buffer.isBuffer(body) : typeof body === 'string') {
                return resolve(body as string | Buffer);
            }
            reject(new TypeError('Unexpected HTTP response body'));
        });
    });
}

export function wrapAsync(fn: (req: HttpRequest, res: HttpResponse, next: NextFunction) => Promise<unknown>): RequestHandler<ParamsDictionary, ApiReply, unknown> {
    return (req, res, next) => {
        // Express 4 does not forward Promise rejections. Also retain its
        // synchronous exception handling when this adapter is invoked directly.
        try {
            void fn(req, res, next).catch(next);
        } catch(err) {
            next(err);
        }
    };
}

export interface BinaryDetection { path: string; type: string }
export function detectBinary(state: unknown, path = '', results: BinaryDetection[] = []): BinaryDetection[] {
    const allowedTypes = ['Array', 'Boolean', 'Date', 'Number', 'Object', 'String'];
    if(!state) {
        return results;
    }
    const type = state.constructor.name;
    if(!allowedTypes.includes(type)) {
        results.push({ path, type });
    }
    if(type === 'Object' && typeof state === 'object') {
        // The original diagnostic includes inherited enumerable properties.
        const record = state as Record<string, unknown>;
        for(const key in record) {
            detectBinary(record[key], `${path}.${key}`, results);
        }
    } else if(Array.isArray(state)) {
        for(let i = 0; i < state.length; ++i) {
            detectBinary(state[i], `${path}[${i}]`, results);
        }
    }
    return results;
}
