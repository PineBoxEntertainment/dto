import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../ReduxActions/connect';
import Slider from '../Components/Form/Range';

import AlertPanel from '../Components/Site/AlertPanel';
import ApiStatus from '../Components/Site/ApiStatus';
import Panel from '../Components/Site/Panel';
import Form from '../Components/Form/Form';
import Checkbox from '../Components/Form/Checkbox';
import CardSizeOption from '../Components/Profile/CardSizeOption';
import GameBackgroundOption from '../Components/Profile/GameBackgroundOption';
import * as actions from '../actions';
import Avatar from '../Components/Site/Avatar';

type OwnProps = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
interface ProfileState {
    newPassword: string; newPasswordAgain: string; email?: string; successMessage?: string;
    enableGravatar?: boolean; windowTimer: number; timerSettings: import('../contracts/data').TimerSettings;
    showBgTexture: boolean; selectedBackground?: string; selectedCardSize?: string;
}
type State = ProfileState;
class Profile extends TimedComponent<Props, State> {
    static displayName = 'Profile';
    declare backgrounds: { name: string; label: string; imageUrl: string }[];
    declare cardSizes: { name: string; label: string }[];
    constructor(props: Props) {
        super(props);

        this.handleSelectBackground = this.handleSelectBackground.bind(this);
        this.handleSelectCardSize = this.handleSelectCardSize.bind(this);
        this.onUpdateAvatarClick = this.onUpdateAvatarClick.bind(this);
        this.onBGTextureToggle = this.onBGTextureToggle.bind(this);
        this.onSaveClick = this.onSaveClick.bind(this);

        this.state = {
            newPassword: '',
            newPasswordAgain: '',
            successMessage: '',
            windowTimer: 10,
            timerSettings: {
                actions: false,
                shootoutAbilities: false
            },
            showBgTexture: true
        };

        this.backgrounds = [
            { name: 'none', label: 'None', imageUrl: 'img/blank.png' },
            { name: 'BG1', label: 'Standard', imageUrl: 'img/background.jpg' },
            { name: 'BG2', label: 'Winter', imageUrl: 'img/background2.png' }
        ];

        this.cardSizes = [
            { name: 'small', label: 'Small' },
            { name: 'normal', label: 'Normal' },
            { name: 'large', label: 'Large' },
            { name: 'x-large', label: 'Extra-Large' }
        ];

        if(!this.props.user) {
            return;
        }
    }

    componentDidMount() {
        this.props.clearProfileStatus();
        this.updateProfile(this.props);
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        if(!props.user) {
            return;
        }

        // If we haven't previously got any user details, then the api probably just returned now, so set the initial user details
        if(previous.user?.username !== props.user.username) {
            this.updateProfile(props);
        }

        if(props.profileSaved && !previous.profileSaved) {
            this.setState({
                successMessage: 'Profile saved successfully.  Please note settings changed here may only apply at the start of your next game.'
            });

            this.updateProfile(props);

            this.later(() => {
                this.props.clearProfileStatus();
                this.setState({ successMessage: undefined });
            }, 5000);
        }
    }

    updateProfile(props: Props) {
        if(!props.user) {
            return;
        }

        this.setState({
            email: props.user.email,
            enableGravatar: !!props.user.enableGravatar,
            windowTimer: props.user.settings.windowTimer ?? 10,
            timerSettings: { ...props.user.settings.timerSettings },
            showBgTexture: props.user.settings.showBgTexture ?? true,
            selectedBackground: props.user.settings.background,
            selectedCardSize: props.user.settings.cardSize
        });
    }

    onTimerSettingToggle(field: 'actions' | 'shootoutAbilities', event: React.ChangeEvent<HTMLInputElement>) {
        this.setState({ timerSettings: { ...this.state.timerSettings, [field]: event.currentTarget.checked } });
    }

    onBGTextureToggle() {
        this.setState({ showBgTexture: !this.state.showBgTexture });
    }

    onSaveClick(state: import('../Components/Form/values').FormValues['profile']) {
        this.setState({
            newPassword: state.newPassword,
            email: state.email,
            successMessage: undefined
        });

        const wrapper = document.querySelector('.wrapper');
        if(wrapper) {
            wrapper.scrollTop = 0;
        }
        if(!this.props.user) {
            return;
        }

        this.props.saveProfile(this.props.user.username, {
            email: state.email,
            password: state.newPassword,
            enableGravatar: this.state.enableGravatar,
            settings: {
                windowTimer: this.state.windowTimer,
                timerSettings: this.state.timerSettings,
                background: this.state.selectedBackground,
                showBgTexture: this.state.showBgTexture,
                cardSize: this.state.selectedCardSize
            }
        });
    }

    onSlideStop(event: { target: { value: string | number } }) {
        let value = parseInt(String(event.target.value), 10);

        if(isNaN(value)) {
            return;
        }

        if(value < 0) {
            value = 0;
        }

        if(value > 10) {
            value = 10;
        }

        this.setState({ windowTimer: value });
    }

    handleSelectBackground(background: string) {
        this.setState({ selectedBackground: background });
    }

    handleSelectCardSize(size: string) {
        this.setState({ selectedCardSize: size });
    }

    onUpdateAvatarClick(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();

        if(this.props.user) {
            this.props.updateAvatar(this.props.user.username);
        }
    }

    render() {
        if(!this.props.user) {
            return <AlertPanel type='error' message='You must be logged in to update your profile' />;
        }

        const initialValues = { email: this.props.user.email };

        return (
            <div className='col-sm-8 col-sm-offset-2 profile full-height'>
                <div className='about-container'>
                    <ApiStatus apiState={ this.props.apiState } successMessage={ this.state.successMessage } />

                    <Form panelTitle='Profile' name='profile' initialValues={ initialValues } apiLoading={ this.props.apiState && this.props.apiState.loading } buttonClass='col-sm-offset-10 col-sm-2' buttonText='Save' onSubmit={ this.onSaveClick }>
                        <span className='col-sm-3 text-center'><Avatar username={ this.props.user.username } /></span>
                        <Checkbox name='enableGravatar' label='Enable Gravatar integration' fieldClass='col-sm-offset-1 col-sm-7'
                            onChange={ e => this.setState({ enableGravatar: e.target.checked }) } checked={ !!this.state.enableGravatar } />
                        <div className='col-sm-3 text-center'>Current profile picture</div>
                        <button type='button' className='btn btn-default col-sm-offset-1 col-sm-3' onClick={ this.onUpdateAvatarClick }>Update avatar</button>
                        <div className='col-sm-12 profile-inner'>
                            <Panel title='Timed Reaction Window'>
                                <p className='help-block small'>Every time a game event occurs that you could react to with a action card, a timer will count down.  At the end of that timer, the window will automatically pass.
                                    This option controls the duration of the timer.</p>
                                <p className='help-block small'>The timer can be configured to show when you have any actions with React in your deck, or to show every time shootout or resolution abilities are played by opponent (useful if you play cards like A Slight Modification).</p>
                                <div className='form-group'>
                                    <label className='col-xs-3 control-label'>Reaction timeout</label>
                                    <div className='col-xs-5 control-label'>
                                        <Slider value={ this.state.windowTimer }
                                            slideStop={ this.onSlideStop.bind(this) }
                                            step={ 1 }
                                            max={ 10 }
                                            min={ 0 } />
                                    </div>
                                    <div className='col-xs-2'>
                                        <input className='form-control text-center' name='timer' value={ this.state.windowTimer } onChange={ this.onSlideStop.bind(this) } />
                                    </div>
                                    <label className='col-xs-2 control-label text-left no-padding'>seconds</label>
                                </div>
                                <div className='form-group'>
                                    <Checkbox name='timerSettings.actions' noGroup label={ 'Show timer if actions with React in deck' } fieldClass='col-sm-6'
                                        onChange={ this.onTimerSettingToggle.bind(this, 'actions') } checked={ this.state.timerSettings.actions } />
                                    <Checkbox name='timerSettings.shootoutAbilities' noGroup label={ 'Show timer for shootout and resolution abilitites' } fieldClass='col-sm-6'
                                        onChange={ this.onTimerSettingToggle.bind(this, 'shootoutAbilities') } checked={ !!this.state.timerSettings.shootoutAbilities } />
                                </div>
                            </Panel>
                        </div>
                        <div className='col-sm-12'>
                            <Panel title='Game Board Background'>
                                <div className='row'>
                                    {
                                        this.backgrounds.map(background => (
                                            <GameBackgroundOption
                                                imageUrl={ background.imageUrl }
                                                key={ background.name }
                                                label={ background.label }
                                                name={ background.name }
                                                onSelect={ this.handleSelectBackground }
                                                selected={ this.state.selectedBackground === background.name } />
                                        ))
                                    }
                                    <Checkbox name='showGameBoardTexture' noGroup label={ 'Show Game Board background texture' } fieldClass='col-sm-6'
                                        onChange={ this.onBGTextureToggle } checked={ this.state.showBgTexture } />
                                </div>
                            </Panel>
                        </div>
                        <div className='col-sm-12'>
                            <Panel title='Card Image Size'>
                                <div className='row'>
                                    <div className='col-xs-12'>
                                        {
                                            this.cardSizes.map(cardSize => (
                                                <CardSizeOption
                                                    key={ cardSize.name }
                                                    label={ cardSize.label }
                                                    name={ cardSize.name }
                                                    onSelect={ this.handleSelectCardSize }
                                                    selected={ this.state.selectedCardSize === cardSize.name } />
                                            ))
                                        }
                                    </div>
                                </div>
                            </Panel>
                        </div>
                    </Form>
                </div>
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiState: state.api.SAVE_PROFILE,
        profileSaved: state.user.profileSaved,
        socket: state.lobby.socket,
        user: state.account.user
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(Profile);
