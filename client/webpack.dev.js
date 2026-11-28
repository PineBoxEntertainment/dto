const ReactRefreshWebpackPlugin = require('@pmmmwh/react-refresh-webpack-plugin');
const merge = require('webpack-merge');
const base = require('./webpack.common.js');
const common = { ...base, module: { ...base.module, rules: base.module.rules.map(rule =>
    rule.loader === 'babel-loader' ? { ...rule, options: { ...rule.options, envName: 'development' } } : rule) } };

module.exports = merge(common, {
    entry: {
        'bundle': ['./index.jsx']
    },
    output: {
        filename: '[name].[fullhash].js'
    },
    mode: 'development',
    devtool: 'inline-source-map',
    devServer: {
        static: './assets',
        hot: true,
        host: process.env.HOST || 'localhost',
        historyApiFallback: true,
        proxy: [{
            context: ['/api', '/socket.io'],
            target: `http://${process.env.LOBBYHOST || 'localhost'}:4000`
        }]
    },
    plugins: [
        new ReactRefreshWebpackPlugin()
    ]
});
