import React from 'react';
import { render } from 'react-dom';
import Application from './Application';
import { Provider } from 'react-redux';
import configureStore from './configureStore';
import { navigate } from './actions';
import 'bootstrap/dist/js/bootstrap';
import Notifications from './Components/Site/Notifications';
import GameDragProvider from './Components/GameBoard/GameDragProvider';
import ErrorBoundary from './Components/Site/ErrorBoundary';

const store = configureStore();

store.dispatch(navigate(window.location.pathname, window.location.search));

window.onpopstate = function(e) {
    store.dispatch(navigate(e.target.location.pathname));
};

render(
    <Provider store={ store }>
        <div className='body'>
            <Notifications />
            <ErrorBoundary message={ 'We\'re sorry, a critical error has occured in the client and we\'re unable to show you anything.  Please try refreshing your browser after filling out a report.' }>
                <GameDragProvider><Application /></GameDragProvider>
            </ErrorBoundary>
        </div>
    </Provider>, document.getElementById('component'));
