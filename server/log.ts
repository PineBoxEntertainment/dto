import winston = require('winston');
import paths = require('./paths.js');
import DailyRotateFile = require('winston-daily-rotate-file');
const { combine, timestamp, simple, colorize, errors } = winston.format;

const rotate = new DailyRotateFile({
    filename: 'townsquare-%DATE%.log',
    dirname: process.env.TOWNSQUARE_LOG_DIR || paths.resolve('server', 'logs'),
    datePattern: 'YYYY-MM-DD',
    maxSize: '20m',
    maxFiles: '14d',
    zippedArchive: true
});

const logger = winston.createLogger({
    format: combine(
        errors({ stack: true }),
        colorize(),
        timestamp(),
        simple()
    ),
    transports: [
        new winston.transports.Console(),
        rotate
    ]
});

export = logger;
