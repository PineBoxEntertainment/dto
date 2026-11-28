interface Modifier { printed: number | null; modifier: number }
type Modifiers = Record<'difficulty' | 'experienced' | 'mad scientist' | 'blessed' | 'huckster' | 'shaman' | 'kung fu', Modifier> & { [skill: string]: Modifier | undefined };
import ReferenceCountedSetProperty = require('./ReferenceCountedSetProperty.js');

class KeywordsProperty {
    data: ReferenceCountedSetProperty;
    printedData: string[];
    modifiers: Modifiers;

    constructor(keywordsString = '') {
        this.data = new ReferenceCountedSetProperty();
        this.printedData = [];
        // this.modifiers.printed: represents printed rating of the skill or difficulty
        // this.modifiers.modifier: represents change to the printed rating
        //             example - blessed: { printed: 2, modifier: -1 } = blessed 1
        this.modifiers = {
            'difficulty': { printed: null, modifier: 0 },
            'experienced': { printed: null, modifier: 0 },
            'mad scientist': { printed: null, modifier: 0 },
            'blessed': { printed: null, modifier: 0 },
            'huckster': { printed: null, modifier: 0 },
            'shaman': { printed: null, modifier: 0 },
            'kung fu': { printed: null, modifier: 0 }
        };
        this.parseKeywords(keywordsString);
    }

    parseKeywords(keywords: string) {
        if(keywords === '') {
            return;
        }

        var firstLine = keywords.split('\n')[0];

        if(firstLine.indexOf('*') !== -1) {
            firstLine.split('*').forEach(keyword => this.addKeyword(keyword, true));
        } else {
            firstLine.split('\u2022').forEach(keyword => this.addKeyword(keyword, true));
        }
    }

    setPrintedValues(results: RegExpExecArray) {
        let keywordName = results[1].toLowerCase().trim();
        this.printedData.push(keywordName);   
        if(!results[2]) {
            return;
        }
        let value = parseInt(results[2]);
        if(isNaN(Number(results[2]))) {
            return;
        }
        if(!this.modifiers[keywordName]) {
            this.modifiers['difficulty'].printed = value;
        } else {
            this.modifiers[keywordName].printed = value;
        }
    }

    addKeyword(keyword: string, isPrinted = false) {
        let results = /([a-z A-Z-]+)(\d*)$/.exec(keyword.toLowerCase().trim());  
        if(results) {
            this.add(results[1].trim());
            if(isPrinted) {
                this.setPrintedValues(results);
            }
        }
    } 

    removeKeyword(keyword: string) {
        this.remove(keyword);
        if(!this.contains(keyword) && this.modifiers[keyword]) {
            this.modifiers[keyword].modifier = 0;
        }
    }

    add(value: string) {
        this.data.add(value);
    }

    remove(value: string) {
        this.data.remove(value);
    }

    contains(value: string) {
        return this.data.contains(value);
    }

    getValues() {
        return this.data.getValues();
    }

    getValue(keyword: string) {
        return this.data.getValue(keyword);
    }

    size() {
        return this.data.size();
    }

    clone() {
        let cloned = new KeywordsProperty();
        cloned.data = this.data.clone();
        cloned.printedData = [...this.printedData];
        cloned.modifiers = {...this.modifiers};
        return cloned;
    }

    hasPrintedKeyword(keyword: string) {
        return this.printedData && this.printedData.includes(keyword);
    }

    getSkillRating(skillName: string, printed = false) {
        if(!this.data.contains(skillName)) {
            return;
        }
        let skill = this.modifiers[skillName];
        if(!skill) {
            return;
        }
        if(printed) {
            return skill.printed;
        } 
        if(Number(skill.printed) + skill.modifier < 0) {
            return 0;
        } 
        return Number(skill.printed) + skill.modifier;
    }

    modifySkillRating(skillName: string, amount: number) {
        const skill = this.modifiers[skillName];
        if(!skill) {
            throw new TypeError('Unknown skill modifier');
        }
        skill.modifier += amount;   
    }

    getDifficulty(printed = false) {
        let difficulty = this.modifiers['difficulty'];
        if(!difficulty) {
            return;
        }
        if(printed) {
            return difficulty.printed;
        } 
        if(Number(difficulty.printed) + difficulty.modifier < 0) {
            return 0;
        } 
        return Number(difficulty.printed) + difficulty.modifier;
    }

    modifyDifficulty(amount: number) {
        this.modifiers['difficulty'].modifier += amount;   
    }

    getExperienceLevel(printed = false) {
        let experienced = this.modifiers['experienced'];
        if(!experienced) {
            return 0;
        }
        if(printed) {
            return experienced.printed;
        } 
        if(Number(experienced.printed) + experienced.modifier < 0) {
            return 0;
        } 
        return Number(experienced.printed) + experienced.modifier;
    }

    modifyExperienceLevel(amount: number) {
        this.modifiers['experienced'].modifier += amount;   
    }
}

export = KeywordsProperty;
