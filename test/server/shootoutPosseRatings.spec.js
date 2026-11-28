const DudeCard = require('../../server/game/dudecard.js');
const Posse = require('../../server/game/gamesteps/shootout/shootoutposse.js');
const {ShootoutStatuses} = require('../../server/game/Constants/index.js');

describe('Shootout posse rating compatibility', function() {
    beforeEach(function() {
        const game = jasmine.createSpyObj('game', ['on', 'removeListener', 'raiseEvent']);
        const owner = {game, outfit: {uuid: 'home'}};
        owner.equals = player => player === owner;
        this.cards = [];
        this.player = {findCardInPlayByUuid: uuid => this.cards.find(card => card.uuid === uuid),
            bulletBonusesAreSwitched: () => false, onlyShooterContributes: () => false};
        this.posse = new Posse({}, this.player, false);
        this.makeDude = data => {
            const dude = new DudeCard(owner, Object.assign({type_code: 'dude'}, data));
            this.cards.push(dude);
            return dude;
        };
    });

    it('retains the empty sentinel and missing requested shooter kind', function() {
        expect(this.posse.findShooter()).toBe(0);
        const draw = this.makeDude({bullets: 3, shooter: 'Draw'});
        this.posse.addToPosse(draw);
        expect(this.posse.findShooter()).toBeUndefined();
        expect(this.posse.findShooter(false)).toBe(draw);
    });

    it('chooses the highest stud and excludes supporting bonuses for shooter-only contribution', function() {
        const low = this.makeDude({bullets: 2, shooter: 'Stud'});
        const high = this.makeDude({bullets: 4, shooter: 'Stud'});
        this.posse.addToPosse(low);
        this.posse.addToPosse(high);
        this.posse.studBonus = 2;
        expect(this.posse.findShooter()).toBe(high);
        expect(this.posse.getStudBonus()).toBe(7);
        this.player.onlyShooterContributes = () => true;
        expect(this.posse.getStudBonus()).toBe(4);
    });

    it('retains raw missing and null shooter-only ratings', function() {
        const dude = this.makeDude({shooter: 'Stud'});
        this.posse.addToPosse(dude);
        this.posse.shooter = dude;
        this.player.onlyShooterContributes = () => true;
        expect(this.posse.getStudBonus()).toBeUndefined();
        dude.bullets = null;
        expect(this.posse.getStudBonus()).toBeNull();
        expect(Number.isNaN(this.posse.getTotalStat('influence'))).toBe(true);
    });

    it('retains duplicate posse entries and attachment-before-dude enumeration', function() {
        const dude = this.makeDude();
        const attachment = {uuid: 'attachment', getType: () => 'goods'};
        dude.attachments.push(attachment);
        this.posse.addToPosse(dude);
        this.posse.addToPosse(dude);
        expect(this.posse.getDudes()).toEqual([dude, dude]);
        expect(this.posse.getCards()).toEqual([attachment, dude, attachment, dude]);
        expect(this.posse.isInPosse(attachment)).toBe(true);
    });

    it('preserves the legacy leader-posse status when resetting an opposing shooter', function() {
        const dude = this.makeDude();
        spyOn(dude, 'isParticipating').and.returnValue(true);
        this.posse.shooter = dude;
        dude.shootoutStatus = ShootoutStatuses.MarkShooter;
        this.posse.resetForTheRound();
        expect(dude.shootoutStatus).toBe(ShootoutStatuses.LeaderPosse);
        expect(this.posse.shooter).toBeNull();
    });
});
