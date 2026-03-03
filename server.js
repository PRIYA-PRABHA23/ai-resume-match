const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { extractTextFromPDF, cleanText } = require('./services/pdfParser');
const { extractSkills, generateSuggestions } = require('./services/aiService');
const { calculateMatch, analyzeKeywordGaps, calculateWeightedScore } = require('./services/matchingEngine');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const uploadsDir = path.join(__dirname, 'uploads');

if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'resume-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed'));
        }
    }
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'AI Resume Matcher API is running',
        timestamp: new Date().toISOString()
    });
});

app.post('/api/analyze', upload.single('resume'), async (req, res) => {
    try {
        // Validate inputs
        if (!req.file) {
            return res.status(400).json({ error: 'Resume file is required' });
        }

        if (!req.body.jobDescription || !req.body.jobDescription.trim()) {
            return res.status(400).json({ error: 'Job description is required' });
        }

        const jobDescription = req.body.jobDescription.trim();

        // Extract text from PDF
        console.log('Parsing PDF:', req.file.filename);
        const pdfBuffer = fs.readFileSync(req.file.path);
        const resumeText = await extractTextFromPDF(pdfBuffer);
        const cleanedResumeText = cleanText(resumeText);

        console.log('Extracted resume text length:', cleanedResumeText.length);

        // Extract skills from resume and job description
        console.log('Extracting skills from resume...');
        const resumeSkills = await extractSkills(cleanedResumeText, 'resume');

        console.log('Extracting skills from job description...');
        const jobSkills = await extractSkills(jobDescription, 'job description');

        console.log('Resume skills:', resumeSkills.length);
        console.log('Job skills:', jobSkills.length);

        // Calculate match
        const matchData = calculateMatch(resumeSkills, jobSkills);
        const weightedScore = calculateWeightedScore(matchData, resumeSkills, jobSkills);

        // Analyze keyword gaps
        const keywordGaps = analyzeKeywordGaps(resumeSkills, jobSkills, matchData.missingSkills);

        // Generate suggestions
        console.log('Generating suggestions...');
        const suggestions = await generateSuggestions(matchData.missingSkills, matchData.matchedSkills);

        // Clean up uploaded file
        fs.unlinkSync(req.file.path);

        // Send response
        const response = {
            matchScore: weightedScore,
            resumeSkills: resumeSkills,
            jobSkills: jobSkills,
            matchedSkills: matchData.matchedSkills,
            missingSkills: matchData.missingSkills,
            suggestions: suggestions,
            keywordGaps: keywordGaps
        };

        console.log('Analysis complete. Match score:', weightedScore);
        res.json(response);

    } catch (error) {
        console.error('Analysis error:', error);

        // Clean up file if it exists
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).json({
            error: 'Failed to analyze resume',
            message: error.message
        });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({
        error: 'Internal server error',
        message: error.message
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`\nResume Matcher API Server`);
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
    console.log(`AI Mode: ${process.env.OPENAI_API_KEY ? 'OpenAI' : 'Mock (Demo)'}\n`);
});

module.exports = app;
