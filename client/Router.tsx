import type { Key } from 'path-to-regexp';
import type { UserDetails, UserPermissions } from './contracts/data';
import type { GameState } from './contracts/game';
import React from 'react';
import toRegex from 'path-to-regexp';
import queryString from 'query-string';

import routes from './routes';
import NotFound from './pages/NotFound';
import Unauthorised from './pages/Unauthorised';

export interface RouteContext { pathname: string; search?: string; user?: UserDetails; currentGame?: GameState }
export interface MatchedRouteContext extends RouteContext { params: Record<string, string | string[] | null | undefined> }
export interface Route { path: string; permission?: keyof UserPermissions; action: (context: MatchedRouteContext) => React.ReactNode }
class Router {
    routes: Route[];
    constructor() {
        this.routes = routes;
    }

    matchUri(path: string, uri: string, search = window.location.search) {
        const keys: Key[] = [];
        const pattern = toRegex(path, keys);
        const match = pattern.exec(uri);

        if(!match) {
            return undefined;
        }

        let params: MatchedRouteContext['params'] = {};

        for(let i = 1; i < match.length; i++) {
            params[keys[i - 1].name] = match[i] !== undefined ? match[i] : undefined;
        }

        const parsedString = queryString.parse(search);

        params = Object.assign(params, parsedString);

        return params;
    }

    resolvePath(context: RouteContext) {
        for(const route of this.routes) {
            const uri = context.pathname;
            const params = this.matchUri(route.path, uri, context.search);

            if(!params) {
                continue;
            }

            if(route.permission && !context.user?.permissions[route.permission]) {
                return <Unauthorised />;
            }
            const result = route.action({ ...context, params });
            if(!result) {
                continue;
            }
            return result;
        }

        return <NotFound />;
    }
}

export default Router;
