import metadata = require('./version.json');
const version: Readonly<{ releaseDate: string; build: string }> = metadata;
export = version;
