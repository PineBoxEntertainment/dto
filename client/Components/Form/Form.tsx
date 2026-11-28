import React from 'react';
import $ from 'jquery';
import type { Validator } from 'jquery';
import Input from './Input';
import Checkbox from './Checkbox';
import TextArea from './TextArea';
import Panel from '../Site/Panel';
import formFields from './formFields.json';
import type { ValidationAttributes } from './Input';
import type { FormName, FormValues } from './values';

const defaults: FormValues = {
    register: { username: '', email: '', password: '', password1: '', enableGravatar: false },
    login: { username: '', password: '' }, forgotpassword: { username: '' },
    resetpassword: { password: '', password1: '' }, profile: { email: '', newPassword: '', newPasswordAgain: '' },
    userAdmin: { username: '' }, newsAdmin: { newsText: '' }, banlistAdmin: { ip: '' }
};
interface Field { name: string; label: string; inputType: string; placeholder?: string; fieldClass?: string;
    labelClass?: string; validationProperties?: ValidationAttributes }
interface Props<Name extends FormName> {
    name: Name; initialValues?: Partial<FormValues[Name]>; onSubmit?: (values: FormValues[Name]) => void;
    apiLoading?: boolean; buttonClass?: string; buttonText?: string; children?: React.ReactNode; panelTitle?: string;
}
export default class Form<Name extends FormName> extends React.Component<Props<Name>, { values: FormValues[Name] }> {
    static displayName = 'Form';
    private form = React.createRef<HTMLFormElement>();
    private validator?: Validator;
    private edited = new Set<string>();
    constructor(props: Props<Name>) {
        super(props);
        this.state = { values: { ...defaults[props.name], ...props.initialValues } };
    }
    componentDidMount() {
        const form = this.form.current;
        if(form) {
            $.validator.unobtrusive.parse(form);
            this.validator = $(form).validate();
        }
    }
    componentDidUpdate(previous: Props<Name>) {
        if(previous.name !== this.props.name) {
            this.edited.clear();
            this.setState({ values: { ...defaults[this.props.name], ...this.props.initialValues } });
        } else if(previous.initialValues !== this.props.initialValues && this.props.initialValues) {
            const fresh = Object.fromEntries(Object.entries(this.props.initialValues).filter(([key]) => !this.edited.has(key)));
            this.setState(({ values }) => ({ values: { ...values, ...fresh } }));
        }
    }
    componentWillUnmount() {
        this.validator?.destroy();
    }
    private change(field: string, value: string | boolean) {
        this.edited.add(field);
        this.setState(({ values }) => ({ values: { ...values, [field]: value } }));
    }
    private onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if(this.form.current && $(this.form.current).valid()) {
            this.props.onSubmit?.(this.state.values);
        }
    };
    render() {
        const fields: Field[] = formFields[this.props.name];
        const values: Record<string, string | boolean> = this.state.values;
        const content = <form ref={ this.form } className='form form-horizontal' onSubmit={ this.onSubmit }>
            { fields.map(field => field.inputType === 'checkbox'
                ? <Checkbox key={ field.name } name={ field.name } label={ field.label } fieldClass={ field.fieldClass }
                    onChange={ event => this.change(field.name, event.currentTarget.checked) } checked={ values[field.name] === true } />
                : field.inputType === 'textarea'
                    ? <TextArea key={ field.name } { ...field } value={ String(values[field.name] ?? '') }
                        onChange={ event => this.change(field.name, event.currentTarget.value) } validationAttributes={ field.validationProperties } />
                    : <Input key={ field.name } { ...field } type={ field.inputType } value={ String(values[field.name] ?? '') }
                        onChange={ event => this.change(field.name, event.currentTarget.value) } validationAttributes={ field.validationProperties } />) }
            { this.props.children }
            <div className='form-group'><div className={ this.props.buttonClass }>
                <button type='submit' className='btn btn-primary' disabled={ this.props.apiLoading }>
                    { this.props.buttonText || 'Submit' } { this.props.apiLoading ? <span className='spinner button-spinner' /> : null }
                </button>
            </div></div>
        </form>;
        return this.props.panelTitle ? <Panel title={ this.props.panelTitle }>{ content }</Panel> : content;
    }
}
