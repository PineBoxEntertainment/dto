import React from 'react';
import Application from './Application';
import ReactDOM from 'react-dom';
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
    ReactDOM.render(<GameDragProvider>
        <Provider store={ store }>
            <div className='body'>
                <Notifications />
                <Application />
            </div>
        </Provider>
    </GameDragProvider>, document.getElementById('component'));
};

render();
