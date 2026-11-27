import Exam from '../models/Exam.js';
import Question from '../models/Question.js';
import User from '../models/User.js';
import { isDbConnected } from '../config/db.js';

// GET /api/admin/exams: List exams with search, status filter, and pagination
export async function getAdminExams(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const {
      search = '',
      status = '',
      subject = '',
      page = 1,
      limit = 20,
    } = req.query;

    const query = {};

    if (status && ['draft', 'scheduled', 'ongoing', 'completed', 'cancelled'].includes(status)) {
      query.status = status;
    }

    if (subject && subject.trim()) {
      query.subject = subject.trim();
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ title: regex }, { subject: regex }, { course: regex }, { branch: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    // Auto-update ongoing/completed statuses based on current time
    const now = new Date();
    await Exam.updateMany(
      { isPublished: true, status: 'scheduled', startTime: { $lte: now }, endTime: { $gt: now } },
      { $set: { status: 'ongoing' } }
    );
    await Exam.updateMany(
      { isPublished: true, status: { $in: ['scheduled', 'ongoing'] }, endTime: { $lte: now } },
      { $set: { status: 'completed' } }
    );

    const [exams, total, statusCounts] = await Promise.all([
      Exam.find(query)
        .populate('questions', 'questionText marks difficulty')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Exam.countDocuments(query),
      Exam.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const counts = {
      all: total,
      draft: 0,
      scheduled: 0,
      ongoing: 0,
      completed: 0,
      cancelled: 0,
    };
    statusCounts.forEach((sc) => {
      if (counts[sc._id] !== undefined) {
        counts[sc._id] = sc.count;
      }
    });

    return res.json({
      exams,
      counts,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/exams/:id: Retrieve single exam with question details
export async function getAdminExamById(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const exam = await Exam.findById(req.params.id).populate('questions');
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    return res.json({ exam });
  } catch (error) {
    next(error);
  }
}

// POST /api/admin/exams: Create exam
export async function createExam(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const {
      title,
      description = '',
      instructions = '',
      subject,
      course = '',
      branch = '',
      semester = '',
      durationMinutes,
      questions = [],
      passingMarks = 0,
      startTime,
      endTime,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Exam title is required.' });
    }

    if (!subject || !subject.trim()) {
      return res.status(400).json({ message: 'Subject is required.' });
    }

    const duration = parseInt(durationMinutes, 10);
    if (isNaN(duration) || duration < 1) {
      return res.status(400).json({ message: 'Duration must be at least 1 minute.' });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'At least one question must be selected for the exam.' });
    }

    // Validate that question IDs exist and calculate total marks
    const validQuestions = await Question.find({ _id: { $in: questions } });
    if (validQuestions.length !== questions.length) {
      return res.status(400).json({ message: 'One or more selected questions are invalid or no longer exist.' });
    }

    const calculatedTotalMarks = validQuestions.reduce((sum, q) => sum + (q.marks || 1), 0);
    const passMarks = parseFloat(passingMarks) || Math.round(calculatedTotalMarks * 0.4);

    if (passMarks > calculatedTotalMarks) {
      return res.status(400).json({ message: 'Passing marks cannot exceed total marks.' });
    }

    // Schedule validation
    let parsedStart = startTime ? new Date(startTime) : null;
    let parsedEnd = endTime ? new Date(endTime) : null;

    if (parsedStart && isNaN(parsedStart.getTime())) {
      return res.status(400).json({ message: 'Invalid start date/time format.' });
    }
    if (parsedEnd && isNaN(parsedEnd.getTime())) {
      return res.status(400).json({ message: 'Invalid end date/time format.' });
    }

    if (parsedStart && parsedEnd && parsedEnd <= parsedStart) {
      return res.status(400).json({ message: 'End date/time must be strictly after start date/time.' });
    }

    const exam = await Exam.create({
      title: title.trim(),
      description: description.trim(),
      instructions: instructions.trim(),
      subject: subject.trim(),
      course: course.trim(),
      branch: branch.trim(),
      semester: semester.trim(),
      durationMinutes: duration,
      questions,
      totalMarks: calculatedTotalMarks,
      passingMarks: passMarks,
      startTime: parsedStart,
      endTime: parsedEnd,
      status: 'draft',
      isPublished: false,
      createdBy: req.user?.id,
    });

    return res.status(201).json({
      message: 'Exam draft created successfully.',
      exam,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/admin/exams/:id: Update exam
export async function updateExam(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const exam = await Exam.findById(id);

    if (!exam) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    if (exam.status === 'completed') {
      return res.status(400).json({ message: 'Completed exams cannot be edited.' });
    }

    const {
      title,
      description = '',
      instructions = '',
      subject,
      course = '',
      branch = '',
      semester = '',
      durationMinutes,
      questions = [],
      passingMarks,
      startTime,
      endTime,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Exam title is required.' });
    }

    if (!subject || !subject.trim()) {
      return res.status(400).json({ message: 'Subject is required.' });
    }

    const duration = parseInt(durationMinutes, 10);
    if (isNaN(duration) || duration < 1) {
      return res.status(400).json({ message: 'Duration must be at least 1 minute.' });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'At least one question must be selected for the exam.' });
    }

    // Validate that questions exist and compute total marks
    const validQuestions = await Question.find({ _id: { $in: questions } });
    if (validQuestions.length !== questions.length) {
      return res.status(400).json({ message: 'One or more selected questions are invalid or no longer exist.' });
    }

    const calculatedTotalMarks = validQuestions.reduce((sum, q) => sum + (q.marks || 1), 0);
    const passMarks = passingMarks !== undefined ? parseFloat(passingMarks) : exam.passingMarks;

    if (passMarks > calculatedTotalMarks) {
      return res.status(400).json({ message: 'Passing marks cannot exceed total marks.' });
    }

    let parsedStart = startTime ? new Date(startTime) : null;
    let parsedEnd = endTime ? new Date(endTime) : null;

    if (parsedStart && isNaN(parsedStart.getTime())) {
      return res.status(400).json({ message: 'Invalid start date/time format.' });
    }
    if (parsedEnd && isNaN(parsedEnd.getTime())) {
      return res.status(400).json({ message: 'Invalid end date/time format.' });
    }

    if (parsedStart && parsedEnd && parsedEnd <= parsedStart) {
      return res.status(400).json({ message: 'End date/time must be strictly after start date/time.' });
    }

    exam.title = title.trim();
    exam.description = description.trim();
    exam.instructions = instructions.trim();
    exam.subject = subject.trim();
    exam.course = course.trim();
    exam.branch = branch.trim();
    exam.semester = semester.trim();
    exam.durationMinutes = duration;
    exam.questions = questions;
    exam.totalMarks = calculatedTotalMarks;
    exam.passingMarks = passMarks;
    exam.startTime = parsedStart;
    exam.endTime = parsedEnd;

    await exam.save();

    return res.json({
      message: 'Exam updated successfully.',
      exam,
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/admin/exams/:id/publish: Publish and schedule exam
export async function publishExam(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const exam = await Exam.findById(id);

    if (!exam) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    if (exam.status === 'cancelled') {
      return res.status(400).json({ message: 'Cancelled exams cannot be published. Update status first.' });
    }

    if (!exam.questions || exam.questions.length === 0) {
      return res.status(400).json({ message: 'Cannot publish an exam with no questions.' });
    }

    if (!exam.startTime || !exam.endTime) {
      return res.status(400).json({ message: 'Start time and end time must be configured before publishing.' });
    }

    const now = new Date();
    if (new Date(exam.endTime) <= new Date(exam.startTime)) {
      return res.status(400).json({ message: 'End date/time must be after start date/time.' });
    }

    exam.isPublished = true;
    if (new Date(exam.startTime) <= now && new Date(exam.endTime) > now) {
      exam.status = 'ongoing';
    } else if (new Date(exam.startTime) > now) {
      exam.status = 'scheduled';
    } else {
      exam.status = 'completed';
    }

    await exam.save();

    return res.json({
      message: `Exam "${exam.title}" published successfully with status "${exam.status}".`,
      exam,
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/admin/exams/:id/cancel: Cancel an exam
export async function cancelExam(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const exam = await Exam.findById(id);

    if (!exam) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    exam.status = 'cancelled';
    exam.isPublished = false;
    await exam.save();

    return res.json({
      message: `Exam "${exam.title}" has been cancelled.`,
      exam,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/admin/exams/:id: Delete draft or cancelled exam
export async function deleteExam(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const exam = await Exam.findById(id);

    if (!exam) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    if (exam.status === 'ongoing') {
      return res.status(400).json({ message: 'Cannot delete an active ongoing exam.' });
    }

    await Exam.findByIdAndDelete(id);

    return res.json({
      message: `Exam "${exam.title}" deleted successfully.`,
      deletedId: id,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/exams/published: Student-facing endpoint to get eligible published exams
// Correct answers and explanations are STRICTLY excluded
export async function getStudentPublishedExams(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.json({ exams: [] });
    }

    const studentId = req.user?.id;
    const student = await User.findById(studentId);

    if (!student || !student.isVerified || student.accountStatus !== 'approved') {
      return res.status(403).json({
        message: 'Student account must be verified and approved by administration to view exams.',
        code: 'ACCESS_DENIED',
      });
    }

    const now = new Date();

    // Auto-update any ongoing or completed statuses
    await Exam.updateMany(
      { isPublished: true, status: 'scheduled', startTime: { $lte: now }, endTime: { $gt: now } },
      { $set: { status: 'ongoing' } }
    );
    await Exam.updateMany(
      { isPublished: true, status: { $in: ['scheduled', 'ongoing'] }, endTime: { $lte: now } },
      { $set: { status: 'completed' } }
    );

    // Filter by publication and active status
    const query = {
      isPublished: true,
      status: { $in: ['scheduled', 'ongoing'] },
    };

    // Branch eligibility filter:
    // If exam specifies a branch, student must match. If exam branch is empty or 'All', all eligible students can see it.
    if (student.branch && student.branch.trim()) {
      const cleanBranch = student.branch.trim();
      const firstWord = cleanBranch.split(/[\s&]+/)[0]; // e.g. "Computer" from "Computer Science & Engineering"
      query.$or = [
        { branch: '' },
        { branch: null },
        { branch: { $exists: false } },
        { branch: /^all$/i },
        { branch: new RegExp(`^${cleanBranch}$`, 'i') },
        { branch: new RegExp(cleanBranch.replace(/&/g, '.*'), 'i') },
        ...(firstWord.length >= 3 ? [{ branch: new RegExp(firstWord, 'i') }] : []),
      ];
    }

    const exams = await Exam.find(query).sort({ startTime: 1, createdAt: -1 });

    return res.json({
      exams: exams.map((e) => {
        const isLive = e.startTime && e.endTime && new Date(e.startTime) <= now && new Date(e.endTime) > now;
        const isUpcoming = e.startTime && new Date(e.startTime) > now;
        const isEnded = e.endTime && new Date(e.endTime) <= now;

        return {
          _id: e._id,
          title: e.title,
          description: e.description,
          instructions: e.instructions,
          subject: e.subject,
          course: e.course,
          branch: e.branch,
          semester: e.semester,
          durationMinutes: e.durationMinutes,
          totalMarks: e.totalMarks,
          passingMarks: e.passingMarks,
          questionCount: e.questions ? e.questions.length : 0,
          startTime: e.startTime,
          endTime: e.endTime,
          status: isLive ? 'ongoing' : isUpcoming ? 'scheduled' : 'completed',
          isLive,
          isUpcoming,
          isEnded,
        };
      }),
    });
  } catch (error) {
    next(error);
  }
}
