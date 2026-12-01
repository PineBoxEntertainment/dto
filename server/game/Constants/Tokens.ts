const Tokens = {
    bounty: 'bounty',
    ghostrock: 'ghostrock',
    includes: (token: string): boolean => {
        const values: unknown[] = Object.values(Tokens);
        return values.includes(token.toLowerCase());
    }
} as const;

export = Tokens;
