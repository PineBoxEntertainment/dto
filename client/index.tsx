import $ from 'jquery';
import 'jquery-validation';
import 'jquery-validation-unobtrusive';
import 'react-bootstrap-typeahead/css/Typeahead.css';
import 'core-js/stable';
import 'regenerator-runtime/runtime';
import './less/site.less';

$.validator.setDefaults({
    highlight: function(element) {
        $(element).closest('.form-group').addClass('has-error');
    },
    unhighlight: function(element) {
        $(element).closest('.form-group').removeClass('has-error');
    }
});

import startDevelopment from './index.dev';
import startProduction from './index.prod';
// Replaced by Webpack DefinePlugin; no Node globals are exposed to the browser.
declare const process: {env: {NODE_ENV?: string}};

if(process.env.NODE_ENV === 'production') {
    startProduction();
} else {
    startDevelopment();
}
