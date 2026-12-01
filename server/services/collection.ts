import type { ICollection, IMonkManager } from 'monk';
import type { DatabaseId } from '../types/user.js';

type Inserted<T> = T & { _id: DatabaseId };

// Monk 7's bundled declaration always returns one document from insert(), even
// for arrays. Its implementation returns MongoDB's ops array for insertMany.
// Correct only that overload; keep the remaining bundled collection APIs.
export type Collection<T extends object> = Omit<ICollection<T>, 'insert'> & {
    insert<Document extends T>(document: Document): Promise<Inserted<Document>>;
    insert(documents: T[]): Promise<Inserted<T>[]>;
};

export function getCollection<T extends object>(db: IMonkManager, name: string): Collection<T> {
    return db.get<T>(name) as unknown as Collection<T>;
}
