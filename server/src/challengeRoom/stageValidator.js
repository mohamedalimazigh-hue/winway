export class StageValidator {
    /**
     * Validate the submission
     * @param {Object} stage - Current stage object
     * @param {any} answer - Player's answer
     * @param {number} timeSpent - Time spent in seconds
     * @param {number} maxDuration - Max duration allowed for the stage
     * @returns {Object} { isValid: boolean, isCorrect: boolean, error: string }
     */
    validate(stage, answer, timeSpent, maxDuration) {
        // 1. Check Timeout (with 2s grace period for latency)
        if (timeSpent > maxDuration + 2) {
            return { isValid: false, isCorrect: false, error: 'Timeout' };
        }

        // 2. Validate based on Type
        switch (stage.type) {
            case 'mcq':
                return this.validateMCQ(stage.data, answer);
            case 'image_word':
                return this.validateImageWord(stage.data, answer);
            case 'puzzle':
                return this.validatePuzzle(stage.data, answer);
            case 'memory':
                return this.validateMemory(stage.data, answer);
            default:
                return { isValid: false, error: 'Unknown stage type' };
        }
    }

    validateMCQ(data, answer) {
        // Answer should be the selected index or text
        // Let's assume index for robustness if possible, or exact text match
        // The data has correctIndex.
        
        // If answer is index (number)
        if (typeof answer === 'number') {
            const isCorrect = answer === data.correctIndex;
            return { isValid: true, isCorrect };
        }
        
        // If answer is text (fallback)
        if (typeof answer === 'string') {
            const correctText = data.options[data.correctIndex];
            const isCorrect = answer === correctText;
            return { isValid: true, isCorrect };
        }

        return { isValid: false, error: 'Invalid answer format' };
    }

    validateImageWord(data, answer) {
        // data.answer is the correct word
        if (typeof answer !== 'string') return { isValid: false, error: 'Invalid answer format' };
        
        const isCorrect = answer.trim().toLowerCase() === data.answer.trim().toLowerCase();
        return { isValid: true, isCorrect };
    }

    validatePuzzle(data, answer) {
        // Puzzle validation is usually client-side heavy (pieces positions).
        // Server trusts the "completed" signal but checks time.
        // Answer could be "completed" or true
        return { isValid: true, isCorrect: !!answer };
    }

    validateMemory(data, answer) {
        // Similar to puzzle
        return { isValid: true, isCorrect: !!answer };
    }
}

export const stageValidator = new StageValidator();
