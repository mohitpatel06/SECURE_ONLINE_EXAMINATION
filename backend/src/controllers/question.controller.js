import Question from '../models/Question.js';
import Exam from '../models/Exam.js';
import { isDbConnected } from '../config/db.js';
import * as xlsx from 'xlsx';

// GET /api/admin/questions: Retrieve questions with filtering, search, and pagination
export async function getQuestions(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const {
      search = '',
      subject = '',
      difficulty = '',
      unit = '',
      page = 1,
      limit = 20,
    } = req.query;

    const query = {};

    if (subject && subject.trim()) {
      query.subject = subject.trim();
    }

    if (difficulty && ['easy', 'medium', 'hard'].includes(difficulty)) {
      query.difficulty = difficulty;
    }

    if (unit && unit.trim()) {
      query.unit = new RegExp(unit.trim(), 'i');
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ questionText: regex }, { subject: regex }, { unit: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [questions, total, distinctSubjects] = await Promise.all([
      Question.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Question.countDocuments(query),
      Question.distinct('subject'),
    ]);

    return res.json({
      questions,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
      subjects: distinctSubjects.filter(Boolean).sort(),
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/questions/:id: Retrieve single question by ID
export async function getQuestionById(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    return res.json({ question });
  } catch (error) {
    next(error);
  }
}

// POST /api/admin/questions: Create single question
export async function createQuestion(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const {
      questionText,
      options,
      correctOptionIndex,
      subject,
      unit = '',
      difficulty = 'medium',
      marks = 1,
      negativeMarks = 0,
      explanation = '',
    } = req.body;

    // Validation
    if (!questionText || !questionText.trim()) {
      return res.status(400).json({ message: 'Question text is required.' });
    }

    if (!Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ message: 'Question must have at least 2 options.' });
    }

    const cleanedOptions = options.map((opt) => String(opt || '').trim());
    if (cleanedOptions.some((opt) => opt === '')) {
      return res.status(400).json({ message: 'All options must contain valid text.' });
    }

    const correctIdx = parseInt(correctOptionIndex, 10);
    if (isNaN(correctIdx) || correctIdx < 0 || correctIdx >= cleanedOptions.length) {
      return res.status(400).json({
        message: `Correct option index must be between 0 and ${cleanedOptions.length - 1}.`,
      });
    }

    if (!subject || !subject.trim()) {
      return res.status(400).json({ message: 'Subject is required.' });
    }

    const validDifficulties = ['easy', 'medium', 'hard'];
    if (!validDifficulties.includes(difficulty)) {
      return res.status(400).json({
        message: `Difficulty must be one of: ${validDifficulties.join(', ')}`,
      });
    }

    const numMarks = parseFloat(marks);
    if (isNaN(numMarks) || numMarks < 0.5) {
      return res.status(400).json({ message: 'Marks must be at least 0.5.' });
    }

    const question = await Question.create({
      questionText: questionText.trim(),
      options: cleanedOptions,
      correctOptionIndex: correctIdx,
      subject: subject.trim(),
      unit: unit.trim(),
      difficulty,
      marks: numMarks,
      negativeMarks: Math.max(0, parseFloat(negativeMarks) || 0),
      explanation: explanation.trim(),
      createdBy: req.user?.id,
    });

    return res.status(201).json({
      message: 'Question created successfully.',
      question,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/admin/questions/:id: Update existing question
export async function updateQuestion(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const {
      questionText,
      options,
      correctOptionIndex,
      subject,
      unit = '',
      difficulty = 'medium',
      marks = 1,
      negativeMarks = 0,
      explanation = '',
    } = req.body;

    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    // Validation
    if (!questionText || !questionText.trim()) {
      return res.status(400).json({ message: 'Question text is required.' });
    }

    if (!Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ message: 'Question must have at least 2 options.' });
    }

    const cleanedOptions = options.map((opt) => String(opt || '').trim());
    if (cleanedOptions.some((opt) => opt === '')) {
      return res.status(400).json({ message: 'All options must contain valid text.' });
    }

    const correctIdx = parseInt(correctOptionIndex, 10);
    if (isNaN(correctIdx) || correctIdx < 0 || correctIdx >= cleanedOptions.length) {
      return res.status(400).json({
        message: `Correct option index must be between 0 and ${cleanedOptions.length - 1}.`,
      });
    }

    if (!subject || !subject.trim()) {
      return res.status(400).json({ message: 'Subject is required.' });
    }

    const validDifficulties = ['easy', 'medium', 'hard'];
    if (!validDifficulties.includes(difficulty)) {
      return res.status(400).json({
        message: `Difficulty must be one of: ${validDifficulties.join(', ')}`,
      });
    }

    const numMarks = parseFloat(marks);
    if (isNaN(numMarks) || numMarks < 0.5) {
      return res.status(400).json({ message: 'Marks must be at least 0.5.' });
    }

    question.questionText = questionText.trim();
    question.options = cleanedOptions;
    question.correctOptionIndex = correctIdx;
    question.subject = subject.trim();
    question.unit = unit.trim();
    question.difficulty = difficulty;
    question.marks = numMarks;
    question.negativeMarks = Math.max(0, parseFloat(negativeMarks) || 0);
    question.explanation = explanation.trim();

    await question.save();

    return res.json({
      message: 'Question updated successfully.',
      question,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/admin/questions/:id: Delete question with active exam protection
export async function deleteQuestion(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;

    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    // Check if question is referenced in published or scheduled exams
    const activeExam = await Exam.findOne({
      questions: id,
      status: { $in: ['scheduled', 'ongoing'] },
      isPublished: true,
    });

    if (activeExam) {
      return res.status(400).json({
        message: `Cannot delete question. It is currently included in an active or scheduled exam: "${activeExam.title}".`,
      });
    }

    // Remove reference from any draft exams
    await Exam.updateMany({ questions: id }, { $pull: { questions: id } });
    await Question.findByIdAndDelete(id);

    return res.json({
      message: 'Question deleted successfully.',
      deletedId: id,
    });
  } catch (error) {
    next(error);
  }
}

// Helper to normalize correct answer from Excel column
function parseCorrectOptionIndex(answerRaw, options) {
  if (answerRaw === undefined || answerRaw === null) return -1;
  const str = String(answerRaw).trim().toUpperCase();

  // If letter: 'A' -> 0, 'B' -> 1, 'C' -> 2, 'D' -> 3, 'E' -> 4
  const letterMap = { A: 0, B: 1, C: 2, D: 3, E: 4, F: 5 };
  if (letterMap[str] !== undefined && letterMap[str] < options.length) {
    return letterMap[str];
  }

  // If number: '1' -> 0, '2' -> 1, etc., or '0' -> 0
  const num = parseInt(str, 10);
  if (!isNaN(num)) {
    if (num >= 1 && num <= options.length) {
      return num - 1;
    }
    if (num === 0 && options.length > 0) {
      return 0;
    }
  }

  // Exact option text match
  const textIdx = options.findIndex(
    (opt) => opt.toLowerCase().trim() === String(answerRaw).toLowerCase().trim()
  );
  if (textIdx !== -1) {
    return textIdx;
  }

  return -1;
}

// POST /api/admin/questions/import: Bulk import questions from parsed rows or base64 Excel/CSV
export async function importQuestions(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    let rows = [];

    // Case 1: Client sent parsed question objects
    if (Array.isArray(req.body.questions)) {
      rows = req.body.questions;
    }
    // Case 2: Client sent base64 file buffer
    else if (req.body.fileBase64) {
      try {
        const buffer = Buffer.from(req.body.fileBase64, 'base64');
        const workbook = xlsx.read(buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
          return res.status(400).json({ message: 'The uploaded Excel file has no sheets.' });
        }
        const sheet = workbook.Sheets[sheetName];
        rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });
      } catch (err) {
        return res.status(400).json({ message: `Failed to parse Excel file: ${err.message}` });
      }
    } else {
      return res.status(400).json({
        message: 'Invalid import payload. Provide "questions" array or "fileBase64" buffer.',
      });
    }

    if (!rows.length) {
      return res.status(400).json({ message: 'No question rows found in the import file.' });
    }

    const validQuestions = [];
    const errors = [];
    const seenTexts = new Set();

    rows.forEach((row, index) => {
      const rowNum = index + 1;

      // Extract question text with flexible header names
      const questionText = String(
        row.questionText || row.Question || row.question || row['Question Text'] || ''
      ).trim();

      if (!questionText) {
        errors.push({ row: rowNum, error: 'Missing question text.' });
        return;
      }

      // Check duplicates within the batch
      const lowerText = questionText.toLowerCase();
      if (seenTexts.has(lowerText)) {
        errors.push({ row: rowNum, error: 'Duplicate question text in this import batch.' });
        return;
      }
      seenTexts.add(lowerText);

      // Extract options (support either options array or Option A, Option B, Option C, Option D)
      let options = [];
      if (Array.isArray(row.options)) {
        options = row.options.map((o) => String(o || '').trim()).filter(Boolean);
      } else {
        const optA = String(row['Option A'] || row.optionA || row.Option1 || row['Option 1'] || '').trim();
        const optB = String(row['Option B'] || row.optionB || row.Option2 || row['Option 2'] || '').trim();
        const optC = String(row['Option C'] || row.optionC || row.Option3 || row['Option 3'] || '').trim();
        const optD = String(row['Option D'] || row.optionD || row.Option4 || row['Option 4'] || '').trim();

        options = [optA, optB, optC, optD].filter((opt) => opt !== '');
      }

      if (options.length < 2) {
        errors.push({
          row: rowNum,
          error: `Question must have at least 2 non-empty options (found ${options.length}).`,
        });
        return;
      }

      // Correct option index
      const answerRaw =
        row.correctOptionIndex !== undefined
          ? row.correctOptionIndex
          : row['Correct Option'] ||
            row.correctAnswer ||
            row.CorrectAnswer ||
            row.Answer ||
            row.answer;

      const correctOptionIndex = parseCorrectOptionIndex(answerRaw, options);
      if (correctOptionIndex === -1 || correctOptionIndex >= options.length) {
        errors.push({
          row: rowNum,
          error: `Invalid or missing correct answer "${answerRaw}". Expected A, B, C, D or 1-${options.length}.`,
        });
        return;
      }

      // Subject
      const subject = String(
        row.subject || row.Subject || req.body.defaultSubject || ''
      ).trim();

      if (!subject) {
        errors.push({
          row: rowNum,
          error: 'Subject is required. Specify Subject in row or default subject.',
        });
        return;
      }

      // Difficulty
      let difficulty = String(
        row.difficulty || row.Difficulty || 'medium'
      ).trim().toLowerCase();
      if (!['easy', 'medium', 'hard'].includes(difficulty)) {
        difficulty = 'medium';
      }

      // Marks
      const marksRaw = row.marks !== undefined ? row.marks : row.Marks;
      const marks = Math.max(0.5, parseFloat(marksRaw) || 1);

      // Negative marks
      const negRaw = row.negativeMarks !== undefined ? row.negativeMarks : row['Negative Marks'] || 0;
      const negativeMarks = Math.max(0, parseFloat(negRaw) || 0);

      // Unit / Topic
      const unit = String(row.unit || row.Unit || row.Topic || row.topic || '').trim();

      // Explanation
      const explanation = String(row.explanation || row.Explanation || '').trim();

      validQuestions.push({
        questionText,
        options,
        correctOptionIndex,
        subject,
        unit,
        difficulty,
        marks,
        negativeMarks,
        explanation,
        createdBy: req.user?.id,
      });
    });

    let insertedQuestions = [];
    if (validQuestions.length > 0) {
      insertedQuestions = await Question.insertMany(validQuestions);
    }

    return res.status(validQuestions.length > 0 ? 200 : 400).json({
      message: `Import completed. ${insertedQuestions.length} questions imported successfully.`,
      totalRows: rows.length,
      successCount: insertedQuestions.length,
      failureCount: errors.length,
      errors,
    });
  } catch (error) {
    next(error);
  }
}
