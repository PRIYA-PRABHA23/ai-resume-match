const { normalizeSkill } = require('../data/skillDatabase');

function calculateMatch(resumeSkills, jobSkills) {
    const normalizedResumeSkills = resumeSkills.map(normalizeSkill);
    const normalizedJobSkills = jobSkills.map(normalizeSkill);

    const matchedSkills = [];
    const missingSkills = [];

    jobSkills.forEach((jobSkill, index) => {
        const normalized = normalizedJobSkills[index];
        if (normalizedResumeSkills.includes(normalized)) {
            matchedSkills.push(jobSkill);
        } else {
            missingSkills.push(jobSkill);
        }
    });

    const matchScore = jobSkills.length > 0
        ? Math.round((matchedSkills.length / jobSkills.length) * 100)
        : 0;

    return {
        matchScore,
        matchedSkills,
        missingSkills,
        totalJobSkills: jobSkills.length,
        totalResumeSkills: resumeSkills.length
    };
}

function analyzeKeywordGaps(resumeSkills, jobSkills, missingSkills) {
    const gaps = [];

    // Categorize missing skills by importance
    missingSkills.forEach(skill => {
        const index = jobSkills.indexOf(skill);
        let importance = 'Low';

        if (index < jobSkills.length * 0.3) {
            importance = 'High';
        } else if (index < jobSkills.length * 0.6) {
            importance = 'Medium';
        }

        gaps.push({
            keyword: skill,
            importance
        });
    });

    const importanceOrder = { 'High': 0, 'Medium': 1, 'Low': 2 };
    gaps.sort((a, b) => importanceOrder[a.importance] - importanceOrder[b.importance]);

    return gaps;
}

function calculateWeightedScore(matchData, resumeSkills, jobSkills) {
    const baseScore = matchData.matchScore;

    const extraSkillsBonus = resumeSkills.length > jobSkills.length ? 5 : 0;

    const skillCountPenalty = resumeSkills.length < 5 ? -10 : 0;

    const weightedScore = Math.max(0, Math.min(100, baseScore + extraSkillsBonus + skillCountPenalty));

    return Math.round(weightedScore);
}

module.exports = {
    calculateMatch,
    analyzeKeywordGaps,
    calculateWeightedScore
};
