import User from '../models/User.js';
import { isDbConnected } from '../config/db.js';

// Get Admin Dashboard Overview Statistics
export async function getAdminStats(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database is not connected.' });
    }

    const [totalStudents, pending, approved, rejected, suspended, unverified] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'student', accountStatus: 'pending' }),
      User.countDocuments({ role: 'student', accountStatus: 'approved' }),
      User.countDocuments({ role: 'student', accountStatus: 'rejected' }),
      User.countDocuments({ role: 'student', accountStatus: 'suspended' }),
      User.countDocuments({ role: 'student', isVerified: false }),
    ]);

    return res.json({
      stats: {
        totalStudents,
        pending,
        approved,
        rejected,
        suspended,
        unverified,
      },
    });
  } catch (error) {
    next(error);
  }
}

// Get Students List with Filter and Search
export async function getStudents(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database is not connected.' });
    }

    const { status, search, page = 1, limit = 50 } = req.query;

    const query = { role: 'student' };

    if (status && ['pending', 'approved', 'rejected', 'suspended'].includes(status)) {
      query.accountStatus = status;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ name: regex }, { email: regex }, { studentId: regex }, { branch: regex }];
    }

    const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
    const [students, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(query),
    ]);

    return res.json({
      students: students.map((s) => s.toJSON()),
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
}

// Update Student Account Status (Approve, Reject, Suspend, Pending)
export async function updateStudentStatus(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database is not connected.' });
    }

    const { id } = req.params;
    const { status, reason } = req.body;

    const allowedStatuses = ['pending', 'approved', 'rejected', 'suspended'];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed values: ${allowedStatuses.join(', ')}`,
      });
    }

    const student = await User.findOne({ _id: id, role: 'student' });
    if (!student) {
      return res.status(404).json({ message: 'Student account not found.' });
    }

    student.accountStatus = status;
    if (reason !== undefined) {
      student.statusReason = reason.trim();
    }
    await student.save();

    return res.json({
      message: `Student account status updated to "${status}".`,
      student: student.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}
