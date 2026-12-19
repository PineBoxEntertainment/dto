import React from 'react';
import Application from './Application';
import { renderApplication } from './applicationRoot';
import { Provider } from 'react-redux';
import configureStore from './configureStore';
import { navigate } from './actions';
import 'bootstrap/dist/js/bootstrap';
import Notifications from './Components/Site/Notifications';
import GameDragProvider from './Components/GameBoard/GameDragProvider';

export default function startApplication() {
    const store = configureStore();

    store.dispatch(navigate(window.location.pathname, window.location.search));

    window.onpopstate = function() {
        store.dispatch(navigate(window.location.pathname, window.location.search));
    };

    const render = () => {
        renderApplication(<GameDragProvider>
            <Provider store={ store }>
                <div className='body'>
                    <Notifications />
                    <Application />
                </div>
            </Provider>
        </GameDragProvider>);
    };

    render();

}
