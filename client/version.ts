import metadata from './version.json';

export interface ReleaseMetadata {
    releaseDate: string;
    build: string;
}

const version: ReleaseMetadata = metadata;
export default version;
