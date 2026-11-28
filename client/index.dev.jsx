import React from 'react';
import Application from './Application';
import { renderApplication } from './applicationRoot';
import { Provider } from 'react-redux';
import configureStore from './configureStore';
import { navigate } from './actions';
import 'bootstrap/dist/js/bootstrap';
import Notifications from './Components/Site/Notifications';
import GameDragProvider from './Components/GameBoard/GameDragProvider';

const store = configureStore();

store.dispatch(navigate(window.location.pathname, window.location.search));

window.onpopstate = function(e) {
    store.dispatch(navigate(e.target.location.pathname));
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
