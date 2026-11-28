import React from 'react';
import Application from './Application';
import ReactDOM from 'react-dom';
import { Provider } from 'react-redux';
import configureStore from './configureStore';
import { navigate } from './actions';
import 'bootstrap/dist/js/bootstrap';
import Notifications from './Components/Site/Notifications';
import { DragDropContext } from 'react-dnd';
import { default as TouchBackend } from 'react-dnd-touch-backend';

const store = configureStore();

store.dispatch(navigate(window.location.pathname, window.location.search));

window.onpopstate = function(e) {
    store.dispatch(navigate(e.target.location.pathname));
};

const DnDContainer = DragDropContext(TouchBackend({ enableMouseEvents: true }))(({children}) => <>{ children }</>);

const render = () => {
    ReactDOM.render(<DnDContainer>
        <Provider store={ store }>
            <div className='body'>
                <Notifications />
                <Application />
            </div>
        </Provider>
    </DnDContainer>, document.getElementById('component'));
};

render();
