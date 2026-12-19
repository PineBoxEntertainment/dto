import React from 'react';
import { renderApplication } from './applicationRoot';
import Application from './Application';
import { Provider } from 'react-redux';
import configureStore from './configureStore';
import { navigate } from './actions';
import 'bootstrap/dist/js/bootstrap';
import Notifications from './Components/Site/Notifications';
import GameDragProvider from './Components/GameBoard/GameDragProvider';
import ErrorBoundary from './Components/Site/ErrorBoundary';
import { productionRootOptions } from './errorReporting';

export default function startApplication() {
    const store = configureStore();

    store.dispatch(navigate(window.location.pathname, window.location.search));

    window.onpopstate = function() {
        store.dispatch(navigate(window.location.pathname, window.location.search));
    };

    renderApplication(
        <Provider store={ store }>
            <div className='body'>
                <Notifications />
                <ErrorBoundary message={ 'We\'re sorry, a critical error has occured in the client and we\'re unable to show you anything.  Please try refreshing your browser after filling out a report.' }>
                    <GameDragProvider><Application /></GameDragProvider>
                </ErrorBoundary>
            </div>
        </Provider>, productionRootOptions);

}
