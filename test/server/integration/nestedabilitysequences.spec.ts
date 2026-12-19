// TODO M2 not sure if we need this
xdescribe('nested ability sequences', function () {
    describe('abilities already in play', function () {
        it('should prompt with all available reactions', function () { });
        describe('when an ability triggers a new ability window', function () {
            it('should prompt again with eligible cards', function () { });
            it('should resolve the current trigger before continuing', function () { });
            it('should continue with the previous reaction window once the current trigger is resolved', function () { });
            it('should not allow abilities to trigger past their limit upon rewinding', function () { });
        });
    });
    describe('when an eligible event is drawn mid-sequence', function () {
        it('should prompt for the drawn card when eligible', function () { });
    });
});
