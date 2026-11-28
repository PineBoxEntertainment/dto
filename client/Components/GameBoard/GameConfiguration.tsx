import type {TimerSettings, UserDetails} from '../../contracts/data';
import type {GameCommandPayloads} from '../../contracts/socket';
export interface ConfigurationProps {timerSettings: TimerSettings; user: UserDetails; onTimerSettingToggle: (...args: GameCommandPayloads['toggleTimerSetting']) => void}
type Props = ConfigurationProps;
import React from 'react';

import Checkbox from '../Form/Checkbox';
import Panel from '../Site/Panel';
import Slider from '../Form/Range';

class GameConfiguration extends React.Component<Props> {
    constructor(props: Props) {
        super(props);

        this.onResetFromProfile = this.onResetFromProfile.bind(this);
    }

    onSlideStop(event: React.ChangeEvent<HTMLInputElement>) {
        let value = parseInt(event.target.value);

        if(isNaN(value)) {
            return;
        }

        if(value < 0) {
            value = 0;
        }

        if(value > 10) {
            value = 10;
        }
        if(this.props.onTimerSettingToggle) {
            this.props.onTimerSettingToggle('windowTimer', value);
        }
    }

    onTimerSettingToggle(option: 'actions' | 'shootoutAbilities', event: React.ChangeEvent<HTMLInputElement>) {
        if(this.props.onTimerSettingToggle) {
            this.props.onTimerSettingToggle(option, event.target.checked);
        }
    }

    onResetFromProfile(event: React.MouseEvent) {
        event.preventDefault();
        this.props.onTimerSettingToggle('windowTimer', this.props.user.settings.windowTimer ?? 0);
        this.props.onTimerSettingToggle('actions', !!this.props.user.settings.timerSettings?.actions);
        this.props.onTimerSettingToggle('shootoutAbilities', !!this.props.user.settings.timerSettings?.shootoutAbilities);
    }

    render() {
        return (
            <div>
                <form className='form form-horizontal'>
                    <Panel title='Timed Reaction Window'>
                        <div className='form-group'>
                            <label className='col-xs-3 control-label'>Reaction timeout</label>
                            <div className='col-xs-5 control-label'>
                                <Slider value={ this.props.timerSettings.windowTimer ?? 0 }
                                    slideStop={ this.onSlideStop.bind(this) }
                                    step={ 1 }
                                    max={ 10 }
                                    min={ 0 } />
                            </div>
                            <div className='col-xs-2'>
                                <input className='form-control text-center' name='timer' value={ this.props.timerSettings.windowTimer } onChange={ this.onSlideStop.bind(this) } />
                            </div>
                            <label className='col-xs-2 control-label text-left no-padding'>seconds</label>
                        </div>
                        <div className='form-group'>
                            <Checkbox name='timerSettings.actions' noGroup label={ 'Show timer if actions with React in deck' } fieldClass='col-sm-6'
                                onChange={ this.onTimerSettingToggle.bind(this, 'actions') } checked={ this.props.timerSettings.actions } />
                            <Checkbox name='timerSettings.shootoutAbilities' noGroup label={ 'Show timer for shootout and resolution abilitites' } fieldClass='col-sm-6'
                                onChange={ this.onTimerSettingToggle.bind(this, 'shootoutAbilities') } checked={ this.props.timerSettings.shootoutAbilities }
                                disabled={ !this.props.timerSettings.actions } />
                        </div>
                    </Panel>
                    <button type='button' className='btn btn-default col-sm-offset-4' onClick={ this.onResetFromProfile }>Reset from Profile</button>
                </form>
            </div>
        );
    }
}

export default GameConfiguration;
