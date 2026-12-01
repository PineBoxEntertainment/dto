import ActionCard = require('../../actioncard.js');
import { requireCard } from '../../types/cardScripts.js';
class EstablishinWhosinCharge extends ActionCard {
    static code = '01105';
    setupCardAbilities() {
        this.job({
            title: 'Establishin\' Who\'s in Charge',
            playType: 'noon',
            target: {
                activePromptTitle: 'Select in-town deed',
                cardCondition: { location: 'play area', condition: card => !card.isOutOfTown() },
                cardType: 'deed'
            },
            message: context => this.game.addMessage('{0} plays {1} marking {2}.', this.owner, this, context.target),
            onSuccess: (job) => {
                requireCard(job.mark).modifyControl(1);
                this.game.addMessage('{0} successfuly established who\'s in charge. {1} is worth 1 more CP', this.owner, job.mark);
            }
        });
    }
}
export = EstablishinWhosinCharge;
