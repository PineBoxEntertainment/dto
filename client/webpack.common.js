const path = require('path');
const webpack = require('webpack');
const { CleanWebpackPlugin } = require('clean-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');

let OctoWebpackPlugin;
let version;

if(process.env.TEAMCITY_VERSION) {
    OctoWebpackPlugin = require('./OctoWebpackPlugin');
    version = require('./version.json');
}

module.exports = {
    resolve: { extensions: ['.ts', '.tsx', '.js', '.jsx'],
        alias: { 'react/jsx-runtime$': require.resolve('react/jsx-runtime') } },
    plugins: (process.env.TEAMCITY_VERSION ? [new OctoWebpackPlugin({ version: version.build })] : []).concat([
        new CleanWebpackPlugin(),
        new HtmlWebpackPlugin({
            template: './views/index.pug',
            inject: true
        }),
        new webpack.ProvidePlugin({
            $: 'jquery',
            jQuery: 'jquery'
        })
    ]),
    output: {
        path: path.resolve(__dirname, 'dist'),
        publicPath: '/'
    },
    optimization: {
        moduleIds: 'deterministic',
        runtimeChunk: 'single',
        splitChunks: {
            cacheGroups: {
                vendor: {
                    test: /[\\/]node_modules[\\/]/,
                    name: 'vendor',
                    chunks: 'all'
                }
            }
        }
    },
    module: {
        rules: [
            { test: /\.[jt]sx?$/, exclude: /node_modules/, loader: 'babel-loader', options: { envName: 'production' } },
            { test: /.(png|woff(2)?|eot|ttf|svg)(\?[a-z0-9=.]+)?$/, use: 'url-loader?limit=25000' },
            { test: /\.css$/, use: ['style-loader', 'css-loader'] },
            { test: /\.less$/, use: ['style-loader', 'css-loader', 'less-loader'] },
            { test: /\.scss$/, use: ['style-loader', 'css-loader', 'sass-loader'] },
            { test: /\.json/, exclude: /node_modules/, type: 'javascript/auto', use: [require.resolve('json-loader')] },
            {
                test: /\.pug$/,
                include: path.join(__dirname, 'views'),
                loader: '@webdiscus/pug-loader',
                options: { basedir: path.join(__dirname, 'views') }
            }
        ]
    }
};
