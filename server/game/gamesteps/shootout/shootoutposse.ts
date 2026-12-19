import DudeCard = require('../../dudecard.js');
import type DrawCard = require('../../drawcard.js');
import type {NumericStat} from '../../types/physicalCards.js';
interface PossePlayer {
    findCardInPlayByUuid(uuid: string): DrawCard | undefined;
    bulletBonusesAreSwitched(): unknown;
    onlyShooterContributes(): unknown;
}
interface PosseShootout {useInfluence?: boolean}
import ShootoutStatuses = require('../../Constants/ShootoutStatuses.js');
/** @typedef {import('../../dudecard')} DudeCard */

class ShootoutPosse {
    shootout: PosseShootout;
    player: PossePlayer;
    posse: string[];
    shooter: DudeCard | null;
    studBonus: number;
    drawBonus: number;
    shooterBonus: number;
    isLeading: boolean | undefined;
    constructor(shootout: PosseShootout, player: PossePlayer, isLeading?: boolean) {
        this.shootout = shootout;
        this.player = player;
        this.posse = [];
        this.shooter = null;
        this.studBonus = 0;
        this.drawBonus = 0;
        this.shooterBonus = 0;
        this.isLeading = isLeading;
    }

    isInPosse(card: {uuid: string; getType(): string | undefined}) {
        if(card.getType() === 'dude') {
            return this.posse.includes(card.uuid);
        }
        if(card.getType() === 'goods' || card.getType() === 'spell') {
            return this.posse.some(dudeUuid => {
                const dude = this.getDude(dudeUuid);
                return dude && dude.hasAttachment(attachment => attachment.uuid === card.uuid);
            });
        }
        return false;
    }

    isEmpty() {
        return this.posse.length === 0;
    }

    addToPosse(dude: DudeCard) {
        this.posse.push(dude.uuid);
        if(this.isLeading) {
            dude.shootoutStatus = ShootoutStatuses.LeaderPosse;
        } else {
            dude.shootoutStatus = ShootoutStatuses.MarkPosse;
        }
    }

    removeFromPosse(dude: DudeCard) {
        this.posse = this.posse.filter(posseDudeUuid => posseDudeUuid !== dude.uuid);
        dude.shootoutStatus = ShootoutStatuses.None;
    }

    findShooter(stud = true): DudeCard | 0 | undefined {
        const dudes = this.getDudes();
        if(dudes.length === 0) {
            return 0;
        }
        const possibleShooters: DudeCard[] = [];
        const otherDudes: DudeCard[] = [];
        const otherTypeDudes: DudeCard[] = [];
        dudes.forEach(dude => {
            const rating = this.shootout.useInfluence ? dude.influence : dude.bullets;
            if((dude.isStud() && stud) || (dude.isDraw() && !stud)) {
                if(Number(rating) > 0) {
                    possibleShooters.push(dude);
                } else {
                    otherDudes.push(dude);
                }
            } else {
                otherTypeDudes.push(dude);
            }
        });
        if(possibleShooters.length > 0) {
            return possibleShooters.reduce((shooter, dude) => {
                if(!shooter) {
                    return dude;
                }
                const rating = this.shootout.useInfluence ? dude.influence : dude.bullets;
                const shooterRating = this.shootout.useInfluence ? shooter.influence : shooter.bullets;
                return Number(rating) > Number(shooterRating) ? dude : shooter;
            });
        }
        if(otherDudes.length > 0) {
            if(dudes.length === otherDudes.length) {
                return otherDudes[0];
            }
            return otherTypeDudes[0];
        }
    }

    getStudBonus(checkSwitched = true): NumericStat {
        if(checkSwitched && this.player.bulletBonusesAreSwitched()) {
            return this.getDrawBonus(false);
        }
        let shooterBonus: NumericStat = 0;
        let tempShooter: DudeCard | 0 | null | undefined = this.shooter;
        if(!tempShooter) {
            tempShooter = this.findShooter();
            if(!tempShooter) {
                return 0;
            }
        }
        if(tempShooter.isStud() && !tempShooter.doesNotProvideBulletRatings()) {
            shooterBonus = this.shootout.useInfluence ? tempShooter.influence : tempShooter.bullets;
        }
        if(this.player.onlyShooterContributes()) {
            return shooterBonus;
        }

        const baseBonus = this.studBonus + Number(shooterBonus);
        return this.posse.reduce((bonus, dudeUuid) => {
            const dude = this.getDude(dudeUuid);
            if(dude && dude.isStud() && !dude.doesNotProvideBulletRatings()) {
                // if dude is shooter, bonus was already counted
                return bonus + (dude !== tempShooter ? 1 : 0);
            }
            return bonus;
        }, baseBonus);
    }

    getDrawBonus(checkSwitched = true): NumericStat {
        if(checkSwitched && this.player.bulletBonusesAreSwitched()) {
            return this.getStudBonus(false);
        }
        let shooterBonus: NumericStat = 0;
        let tempShooter: DudeCard | 0 | null | undefined = this.shooter;
        if(!tempShooter) {
            tempShooter = this.findShooter(false);
            if(!tempShooter) {
                return 0;
            }
        }
        if(tempShooter.isDraw() && !tempShooter.doesNotProvideBulletRatings()) {
            shooterBonus = this.shootout.useInfluence ? tempShooter.influence : tempShooter.bullets;
        }
        if(this.player.onlyShooterContributes()) {
            return shooterBonus;
        }

        const baseBonus = this.drawBonus + Number(shooterBonus);
        return this.posse.reduce((bonus, dudeUuid) => {
            const dude = this.getDude(dudeUuid);
            if(dude && dude.isDraw() && !dude.doesNotProvideBulletRatings()) {
                // if dude is shooter, bonus was already counted
                return bonus + (dude !== tempShooter ? 1 : 0);
            }
            return bonus;
        }, baseBonus);
    }

    pickShooter(shooter: DudeCard) {
        this.shooter = shooter;
        if(this.isLeading) {
            shooter.shootoutStatus = ShootoutStatuses.LeaderShooter;
        } else {
            shooter.shootoutStatus = ShootoutStatuses.MarkShooter;
        }
        this.shooter.lastingEffect(null, ability => ({
            until: {
                onShootoutRoundFinished: () => true
            },
            match: shooter,
            effect: ability.effects.dynamicBullets(() => this.shooterBonus)
        }));
    }

    getTotalStat(stat: string) {
        return this.getDudes().reduce((memo, dude) => memo + Number(dude.getStat(stat)), 0);
    }

    actOnPosse(action: (dude: DudeCard) => unknown, exception: (dude: DudeCard) => unknown = () => false) {
        this.getDudes(dude => !exception(dude)).forEach(dude => action(dude));
    }

    /**
     * Returns dudes in the posse matching the `condition`.
     *
     * @param {(dude: DudeCard) => boolean} condition - condition that the dude should match.
     * @returns {Array.<DudeCard>} - array of dudes matching condition.
     */
    getDudes(condition: (dude: DudeCard) => unknown = () => true): DudeCard[] {
        return this.posse.map(dudeUuid => this.getDude(dudeUuid)).filter((card): card is DudeCard => !!card && !!condition(card));
    }

    /**
     * Returns attachments on dudes in the posse matching the `condition`.
     *
     * @param {(dude: DrawCard) => boolean} condition - condition that the attachment should match.
     * @returns {Array.<DrawCard>} - array of attachments matching condition.
     */
    getAttachments(condition: (card: DrawCard) => unknown = () => true) {
        const attachments = this.getDudes().map(dude => dude.attachments);
        const allAttachments: DrawCard[] = [];
        return allAttachments.concat(...attachments).filter(card => card && condition(card));
    }

    /**
     * Returns cards in the posse matching the `condition`.
     *
     * @param {(card: DrawCard) => boolean} condition - condition that the card should match.
     * @returns {Array.<DrawCard>} - array of cards matching condition.
     */
    getCards(condition: (card: DrawCard) => unknown = () => true) {
        return this.getDudes().reduce<DrawCard[]>((result, dude) => {
            result = result.concat(dude.attachments.filter(att => condition(att)));
            if(condition(dude)) {
                result.push(dude);
            }
            return result;
        }, []);
    }

    /**
     * Returns true if there is dude matching the `predicate`.
     *
     * @param {(dude: DudeCard) => boolean} predicate - predicate that the dude should match.
     * @returns {boolean} - true if there is dude matchinf the `predicate`, false otherwise.
     */
    findInPosse(predicate: (dude: DudeCard) => unknown = () => true) {
        return this.posse.map(dudeUuid => this.getDude(dudeUuid)).find(card => card && predicate(card));
    }

    private getDude(uuid: string) {
        const card = this.player.findCardInPlayByUuid(uuid);
        if(card && !(card instanceof DudeCard)) {
            throw new TypeError('A posse entry must refer to a dude');
        }
        return card;
    }

    resetForTheRound() {
        if(this.shooter && this.shooter.isParticipating()) {
            this.shooter.shootoutStatus = ShootoutStatuses.LeaderPosse;
            this.shooter = null;
        }
    }
}

export = ShootoutPosse;
