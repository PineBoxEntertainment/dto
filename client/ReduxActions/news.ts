import type { AppAction } from '../reducers/actions';
import type { ApiRequest } from './types';
import type { NewsItem } from '../contracts/data';
export function fetchNews(): ApiRequest {
    return loadNews();
}

export function requestNews(): AppAction {
    return { type: 'REQUEST_NEWS' };
}

export function receiveNews(news: NewsItem[]): AppAction {
    return { type: 'RECEIVE_NEWS', response: { news } };
}

export function loadNews(options?: { limit?: number; forceLoad?: boolean }): ApiRequest {
    const params: { limit?: number } = {};

    if(options && options.limit) {
        params.limit = options.limit;
    }

    return {
        types: ['REQUEST_NEWS', 'RECEIVE_NEWS'],
        shouldCallAPI: (state) => {
            return state.news.news.length === 0 || !!options?.forceLoad;
        },
        APIParams: { url: '/api/news/', cache: false, data: params }
    };
}

export function addNews(newsText: string): ApiRequest {
    return {
        types: ['ADD_NEWS', 'NEWS_ADDED'],
        shouldCallAPI: () => {
            return true;
        },
        APIParams: {
            url: '/api/news',
            type: 'POST',
            data: JSON.stringify({ text: newsText })
        }
    };
}

export function saveNews(id: string, text: string): ApiRequest {
    return {
        types: ['SAVE_NEWS', 'NEWS_SAVED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: `/api/news/${id}`,
            type: 'PUT',
            data: JSON.stringify({ text: text })
        }
    };
}

export function deleteNews(id: string): ApiRequest {
    return {
        types: ['DELETE_NEWS', 'NEWS_DELETED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: `/api/news/${id}`,
            type: 'DELETE'
        }
    };
}

export function clearNewsStatus(): AppAction {
    return {
        type: 'CLEAR_NEWS_STATUS'
    };
}
