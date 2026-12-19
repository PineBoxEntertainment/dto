import { render, screen } from '@testing-library/react';
import Router from './Router';
import type { Route } from './Router';
import TimedComponent from './Components/Site/TimedComponent';
jest.mock('./routes', () => ({ __esModule: true, default: [] }));

test('router extracts route parameters and retains repeated/empty query values', () => {
    const router = new Router();
    expect(router.matchUri('/events/:id', '/events/card', '?page=2&tag=one&tag=two&empty'))
        .toEqual({ id: 'card', page: '2', tag: ['one', 'two'], empty: null });
    expect(router.matchUri('/events/:id', '/other', '')).toBeUndefined();
});

test('permission is checked before a protected route action runs', () => {
    const action = jest.fn(() => <div>Protected</div>);
    const route: Route = { path: '/admin', permission: 'canManageEvents', action };
    const router = new Router(); router.routes = [route];
    render(<>{ router.resolvePath({ pathname: '/admin', search: '' }) }</>);
    expect(screen.getByText('Sorry, you are not authorised to view that page.')).toBeVisible();
    expect(action).not.toHaveBeenCalled();
});

test('missing routes render a not-found page', () => {
    const router = new Router();
    render(<>{ router.resolvePath({ pathname: '/missing', search: '' }) }</>);
    expect(screen.getByText(/couldn't be found/i)).toBeVisible();
});

test('page-owned delays are cancelled after navigation unmounts the component', () => {
    jest.useFakeTimers();
    const navigate = jest.fn();
    class Page extends TimedComponent<object, object> {
        componentDidMount() {
            this.later(navigate, 100);
        }
        render() {
            return <div>Page</div>;
        }
    }
    const { unmount } = render(<Page />);
    unmount(); jest.runAllTimers();
    expect(navigate).not.toHaveBeenCalled();
    jest.useRealTimers();
});

test('a page retained by a transition cannot redirect after its route has changed', () => {
    jest.useFakeTimers();
    const redirect = jest.fn();
    class Page extends TimedComponent<object, object> {
        componentDidMount() {
            this.later(redirect, 100);
        }
        render() {
            return null;
        }
    }
    const previous = window.location.pathname;
    const { unmount } = render(<Page />);
    window.history.replaceState({}, '', '/another-route');
    jest.runAllTimers();
    expect(redirect).not.toHaveBeenCalled();
    unmount(); window.history.replaceState({}, '', previous); jest.useRealTimers();
});
