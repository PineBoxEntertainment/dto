import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import $ from 'jquery';
import Profile from './Profile';
import UserAdmin from './UserAdmin';
import { createAppStore } from '../configureStore.base';
import type { UserDetails } from '../contracts/data';

jest.mock('react-redux-toastr', () => ({ reducer: jest.requireActual('react-redux-toastr/lib/reducer').default }));
jest.mock('jquery', () => ({ __esModule: true, default: { ajax: jest.fn() } }));
jest.mock('react-bootstrap-slider', () => ({ __esModule: true, default: () => null }));
jest.mock('../Components/Form/Form', () => ({ __esModule: true, default: ({ children, onSubmit }: {
    children?: import('react').ReactNode;
    onSubmit?: (state: { email: string; newPassword: string; newPasswordAgain: string }) => void;
}) => <div>{ children }<button onClick={ () => onSubmit?.({ email: 'changed@example.test', newPassword: '', newPasswordAgain: '' }) }>Submit profile</button></div> }));

const user: UserDetails = { username: 'alice', email: 'alice@example.test', avatarLink: '', discord: {}, blockList: [],
    settings: { windowTimer: 5, timerSettings: { actions: true } }, permissions: { canManagePermissions: true } };
beforeEach(() => jest.mocked($.ajax).mockReset());

test('profile initializes late user settings and edits a copied timer preference', async () => {
    const store = createAppStore();
    render(<Provider store={ store }><Profile /></Provider>);
    expect(screen.getByText('You must be logged in to update your profile')).toBeVisible();
    Object.freeze(user.settings.timerSettings);
    act(() => {
        store.dispatch({ type: 'ACCOUNT_AUTH_VERIFIED', response: { user } });
    });
    const checkbox = screen.getByRole('checkbox', { name: 'Show timer if actions with React in deck' });
    expect(checkbox).toBeChecked();
    await userEvent.setup().click(checkbox);
    expect(user.settings.timerSettings?.actions).toBe(true);
    jest.mocked($.ajax).mockResolvedValueOnce({ success: true, user: { ...user, email: 'changed@example.test' }, token: 'new' });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Submit profile' }));
    const body = JSON.parse(String(jest.mocked($.ajax).mock.calls[0][1]?.data));
    expect(body.data.settings.timerSettings.actions).toBe(false);
});

test('user administration saves edited permissions without mutating the cached user', async () => {
    const store = createAppStore();
    const currentUser = { ...user, permissions: { canEditNews: false } };
    Object.freeze(currentUser.permissions); Object.freeze(currentUser);
    store.dispatch({ type: 'ACCOUNT_AUTH_VERIFIED', response: { user } });
    store.dispatch({ type: 'RECEIVE_FINDUSER', response: { user: currentUser } });
    render(<Provider store={ store }><UserAdmin /></Provider>);
    await userEvent.setup().click(screen.getByRole('checkbox', { name: 'News Editor' }));
    jest.mocked($.ajax).mockResolvedValueOnce({ success: true });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Save', exact: true }));
    const body = JSON.parse(String(jest.mocked($.ajax).mock.calls[0][1]?.data));
    expect(body.userToChange.permissions.canEditNews).toBe(true);
    expect(store.getState().admin.currentUser?.permissions.canEditNews).toBe(false);
});
