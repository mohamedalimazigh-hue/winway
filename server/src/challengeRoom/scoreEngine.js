export class ScoreEngine {
    constructor() {
        this.POINTS_CORRECT = 3;
        this.POINTS_WRONG = 0;
        
        // Speed bonus points for Puzzle/Memory
        this.RANK_POINTS = [3, 2, 1]; // 1st, 2nd, 3rd
    }

    /**
     * Calculate score for MCQ/ImageWord
     * @param {boolean} isCorrect 
     * @returns {number} points
     */
    calculateStandardScore(isCorrect) {
        return isCorrect ? this.POINTS_CORRECT : this.POINTS_WRONG;
    }

    /**
     * Calculate score for Puzzle/Memory based on rank
     * @param {number} rank - 0-based index of completion order (0 = 1st)
     * @returns {number} points
     */
    calculateRankedScore(rank) {
        if (rank < 0 || rank >= this.RANK_POINTS.length) {
            return 0;
        }
        return this.RANK_POINTS[rank];
    }
}

export const scoreEngine = new ScoreEngine();
