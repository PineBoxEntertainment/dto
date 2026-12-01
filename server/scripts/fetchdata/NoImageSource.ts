class NoImageSource {
    fetchImage(): Promise<void> {
        return Promise.resolve();
    }
}
export = NoImageSource;
