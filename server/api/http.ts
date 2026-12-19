import type { NextFunction, RequestHandler, ErrorRequestHandler } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import type { ApiReply, HttpRequest, HttpResponse, AuthenticatedRequest } from '../types/http.js';
import type ConfigService = require('../services/ConfigService.js');
import { wrapAsync } from '../util.js';
import logger = require('../log.js');

export class HttpError extends Error {
    constructor(public readonly status: number, message: string) {
        super(message);
    }
}

function hasUser(req: HttpRequest): req is AuthenticatedRequest {
    return req.user !== undefined;
}

export function wrapAuthenticated(fn: (req: AuthenticatedRequest, res: HttpResponse, next: NextFunction) => Promise<unknown>): RequestHandler<ParamsDictionary, ApiReply, unknown> {
    return wrapAsync(async (req, res, next) => {
        if(!hasUser(req)) {
            return res.status(401).send({ message: 'Unauthorized' });
        }
        return fn(req, res, next);
    });
}

export function clientIp(req: HttpRequest): string | undefined {
    const forwarded = req.headers['x-forwarded-for'];
    return req.get('x-real-ip') || (Array.isArray(forwarded) ? forwarded[0] : forwarded) || req.socket.remoteAddress;
}

export function requiredConfig(config: ConfigService, key: 'secret' | 'hmacSecret' | 'dbPath'): string {
    const value = config.getValue(key);
    if(typeof value !== 'string' || !value) {
        throw new Error(`${key} must be configured`);
    }
    return value;
}

export const apiErrorHandler: ErrorRequestHandler<ParamsDictionary, ApiReply, unknown> = (err: unknown, req, res, next) => {
    if(res.headersSent) {
        return next(err);
    }
    if(err instanceof HttpError) {
        return res.status(err.status).send({ success: false, message: err.message });
    }
    if(err instanceof SyntaxError && 'status' in err && err.status === 400) {
        return res.status(400).send({ success: false, message: 'Invalid JSON' });
    }
    logger.error(err);
    if(req.xhr) {
        return res.status(500).send({ success: false });
    }
    next(err);
};
