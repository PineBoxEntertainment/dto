import type {RootState} from './reducers';
import type {BoundActions} from './ReduxActions/connect';
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions>;
interface State {incompatibleBrowser?: boolean; cannotLoad?: boolean}
import React from 'react';
import $ from 'jquery';
import { connect } from './ReduxActions/connect';
import AnimatedGroup from './Components/Site/AnimatedGroup';

import ErrorBoundary from './Components/Site/ErrorBoundary';
import NavBar from './Components/Site/NavBar';
import Router from './Router';
import {tryParseJSON} from './util';
import AlertPanel from './Components/Site/AlertPanel';
import * as actions from './actions';

export class Application extends React.Component<Props, State> {
    router = new Router();
    ajaxError = (_event: Event, xhr: {status: number}) => {
        if(xhr.status === 403) {
            this.props.navigate('/unauth');
        }
    };
    constructor(props: Props) {
        super(props);

        this.state = {
        };
    }

    componentDidMount() {
        try {
            const token = localStorage.getItem('token');
            const refreshToken = localStorage.getItem('refreshToken');
            if(token && refreshToken) {
                const parsed = tryParseJSON(refreshToken);
                if(parsed && 'id' in parsed && typeof parsed.id === 'string' && 'username' in parsed && typeof parsed.username === 'string' && 'token' in parsed && typeof parsed.token === 'string') {
                    this.props.setAuthTokens(token, {id:parsed.id,username:parsed.username,token:parsed.token});
                    this.props.authenticate();
                }
            }
        } catch{
            this.setState({cannotLoad:true});
        }
        this.props.loadCards();
        this.props.loadPacks();
        this.props.loadRestrictedList();

        $(document).on('ajaxError.townsquare', this.ajaxError);

        this.props.connectLobby();
    }

    componentWillUnmount() {
        $(document).off('ajaxError.townsquare', this.ajaxError);
    }

    componentDidUpdate(previous: Props) {
        if(previous.currentGame && !this.props.currentGame) {
            this.props.setContextMenu([]);
        }
    }

    render() {
        const gameBoardVisible = this.props.currentGame && this.props.currentGame.started;

        let component = this.router.resolvePath({
            pathname: this.props.path || '/',
            search: this.props.search,
            user: this.props.user,
            currentGame: this.props.currentGame
        });

        if(this.state.incompatibleBrowser) {
            component = <AlertPanel type='error' message='Your browser does not provide the required functionality for this site to work.  Please upgrade your browser.  The site works best with a recet version of Chrome, Safari or Firefox' />;
        } else if(this.state.cannotLoad) {
            component = <AlertPanel type='error' message='This site requires the ability to store cookies and local site data to function.  Please enable these features to use the site.' />;
        }

        let backgroundClass = 'bg';
        if(gameBoardVisible && this.props.user) {
            switch(this.props.user.settings.background) {
                case 'BG1':
                    backgroundClass = 'bg-board';
                    break;
                case 'BG2':
                    backgroundClass = 'bg-board2';
                    break;
                default:
                    backgroundClass = '';
                    break;
            }
        }

        return (<div className={ backgroundClass }>
            <NavBar title='Doomtown Online' />
            <div className='wrapper'>
                <div className='container content'>
                    <ErrorBoundary navigate={ this.props.navigate } errorPath={ this.props.path } message={ 'We\'re sorry - something\'s gone wrong.' }>
                        <AnimatedGroup transitionName='pages' transitionEnterTimeout={ 600 } transitionLeaveTimeout={ 600 }>
                            { component }
                        </AnimatedGroup>
                    </ErrorBoundary>
                </div>
            </div>
        </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        currentGame: state.lobby.currentGame,
        path: state.navigation.path,
        search: state.navigation.search,
        token: state.auth.token,
        user: state.account.user
    };
}

export default connect(mapStateToProps, actions)(Application);
