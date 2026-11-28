import React from 'react';
import ReCAPTCHA from 'react-google-recaptcha';
import type { ReCAPTCHAProps } from 'react-google-recaptcha';

export default class Captcha extends React.Component<ReCAPTCHAProps> {
    private captcha = React.createRef<ReCAPTCHA>();
    componentWillUnmount() {
        this.captcha.current?.reset();
    }
    render() {
        return <ReCAPTCHA { ...this.props } ref={ this.captcha } />;
    }
}
