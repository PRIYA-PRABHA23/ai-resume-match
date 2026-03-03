const { getAllSkills, normalizeSkill } = require('../data/skillDatabase');

// Mock AI service for demonstration (when OpenAI API is not available)
const useMockAI = !process.env.OPENAI_API_KEY;

let openai = null;
if (!useMockAI) {
    try {
        const { OpenAI } = require('openai');
        openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });
    } catch (error) {
        console.warn('OpenAI not configured, using mock AI service');
    }
}

// extract skills from text (uses OpenAI if available, otherwise falls back to pattern matching)
async function extractSkills(text, context = 'resume') {
    if (useMockAI || !openai) {
        return extractSkillsMock(text);
    }

    try {
        const prompt = `Extract all technical skills, tools, frameworks, and relevant soft skills from the following ${context}. Return ONLY a JSON array of skill names, nothing else.

${context === 'resume' ? 'Resume' : 'Job Description'}:
${text}

Return format: ["skill1", "skill2", "skill3"]`;

        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [
                {
                    role: 'system',
                    content: 'You are a skilled resume analyzer. Extract skills accurately and return them as a JSON array.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            temperature: 0.3,
            max_tokens: 500
        });

        const content = response.choices[0].message.content.trim();
        const skills = JSON.parse(content);
        return skills.map(s => s.trim());
    } catch (error) {
        console.error('AI extraction error, falling back to mock:', error);
        return extractSkillsMock(text);
    }
}

// fallback skill extraction using pattern matching
function extractSkillsMock(text) {
    const allSkills = getAllSkills();
    const foundSkills = new Set();

    const normalizedText = text.toLowerCase();

    // Find skills by exact match (case-insensitive)
    allSkills.forEach(skill => {
        const normalized = normalizeSkill(skill);
        const regex = new RegExp(`\\b${normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (regex.test(normalizedText)) {
            foundSkills.add(skill);
        }
    });

    return Array.from(foundSkills);
}

// generate suggestions based on what's missing
async function generateSuggestions(missingSkills, matchedSkills) {
    if (useMockAI || !openai) {
        return generateSuggestionsMock(missingSkills, matchedSkills);
    }

    try {
        const prompt = `Based on the following analysis, provide 5 specific, actionable suggestions to improve the resume for this job:

Matched Skills: ${matchedSkills.join(', ')}
Missing Skills: ${missingSkills.join(', ')}

Provide practical advice on how to highlight existing skills better and acquire missing skills. Return as a JSON array of strings.`;

        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [
                {
                    role: 'system',
                    content: 'You are a career advisor providing resume improvement suggestions.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            temperature: 0.7,
            max_tokens: 400
        });

        const content = response.choices[0].message.content.trim();
        const suggestions = JSON.parse(content);
        return suggestions;
    } catch (error) {
        console.error('AI suggestion error, falling back to mock:', error);
        return generateSuggestionsMock(missingSkills, matchedSkills);
    }
}

function generateSuggestionsMock(missingSkills, matchedSkills) {
    const suggestions = [];

    if (missingSkills.length > 0) {
        suggestions.push(
            `Consider adding projects or experience with ${missingSkills.slice(0, 3).join(', ')} to strengthen your profile.`
        );
        suggestions.push(
            `Highlight any transferable skills that relate to ${missingSkills[0] || 'the required technologies'}.`
        );
    }

    if (matchedSkills.length > 0) {
        suggestions.push(
            `Emphasize your experience with ${matchedSkills.slice(0, 2).join(' and ')} by adding specific achievements and metrics.`
        );
    }

    suggestions.push(
        'Use action verbs and quantify your achievements (e.g., "Improved performance by 40%").'
    );

    suggestions.push(
        'Tailor your resume summary to directly address the key requirements mentioned in the job description.'
    );

    return suggestions.slice(0, 5);
}

module.exports = {
    extractSkills,
    generateSuggestions
};
