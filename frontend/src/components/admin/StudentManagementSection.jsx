import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  X,
} from 'lucide-react';
import { api } from '../../api/client.js';

export default function StudentManagementSection({ onNotify }) {
  const [students, setStudents] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Modal State
  const [modalStudent, setModalStudent] = useState(null);
  const [modalAction, setModalAction] = useState(null); // 'reject' or 'suspend'
  const [modalReason, setModalReason] = useState('');

  const fetchStudents = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get(
        `/admin/students?status=${activeTab === 'all' ? '' : activeTab}&search=${encodeURIComponent(searchQuery)}`,
        { role: 'admin' }
      );
      setStudents(res.students || []);
    } catch (err) {
      onNotify('error', err.message || 'Failed to load student records.');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, searchQuery, onNotify]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleUpdateStatus = async (studentId, newStatus, reason = '') => {
    setActionLoadingId(studentId);
    try {
      const res = await api.patch(
        `/admin/students/${studentId}/status`,
        {
          status: newStatus,
          reason,
        },
        { role: 'admin' }
      );
      onNotify('success', `Status for ${res.student.name} updated to "${newStatus}".`);
      setModalStudent(null);
      setModalReason('');
      fetchStudents();
    } catch (err) {
      onNotify('error', err.message || 'Failed to update student account status.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const openActionModal = (student, actionType) => {
    setModalStudent(student);
    setModalAction(actionType);
    setModalReason(
      actionType === 'reject'
        ? 'Invalid enrollment records or mismatched student ID.'
        : 'Disciplinary examination suspension.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Student Management Panel */}
      <div className="rounded-xl border border-line bg-white shadow-panel overflow-hidden">
        {/* Header controls: Tabs and Search */}
        <div className="p-6 border-b border-line space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-navy-950">Student Enrollment & Verification</h2>
              <p className="text-xs text-muted mt-0.5">
                Review student identity, verify email ownership, and approve examination privileges.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchStudents}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-surface transition"
            >
              <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
              <span>Refresh List</span>
            </button>
          </div>

          {/* Filter Tabs & Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'All Students' },
                { id: 'pending', label: 'Pending Review' },
                { id: 'approved', label: 'Approved' },
                { id: 'rejected', label: 'Rejected' },
                { id: 'suspended', label: 'Suspended' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-navy-900 text-white shadow-xs'
                      : 'bg-surface text-navy-900 hover:bg-line'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, roll no, email..."
                className="w-full rounded-md border border-line bg-white pl-9 pr-3.5 py-1.5 text-xs text-ink outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-line bg-surface/70 text-navy-900 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4 sm:px-6">Student Details</th>
                <th className="py-3.5 px-4">Roll No / Student ID</th>
                <th className="py-3.5 px-4">Academic Branch</th>
                <th className="py-3.5 px-4">Email Verification</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Administrative Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-muted">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-accent-600" />
                    Loading student records...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-muted">
                    No student records found matching the current filter.
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student._id} className="hover:bg-surface/50 transition">
                    {/* Name & Contact */}
                    <td className="py-4 px-4 sm:px-6">
                      <div className="font-semibold text-navy-950 text-sm">{student.name}</div>
                      <div className="text-muted text-[11px] mt-0.5">{student.email}</div>
                      {student.phone && <div className="text-muted text-[10px] mt-0.5">{student.phone}</div>}
                    </td>

                    {/* Roll No */}
                    <td className="py-4 px-4 font-mono font-semibold text-ink">
                      {student.studentId || 'N/A'}
                    </td>

                    {/* Course / Branch */}
                    <td className="py-4 px-4">
                      <div className="font-medium text-navy-900">{student.course}</div>
                      <div className="text-muted text-[11px]">{student.branch}</div>
                      <div className="text-slate-400 text-[10px]">{student.semester}</div>
                    </td>

                    {/* Verification Status */}
                    <td className="py-4 px-4">
                      {student.isVerified ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-success bg-success-soft px-2.5 py-0.5 rounded-full text-[11px]">
                          <CheckCircle2 size={12} /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full text-[11px]">
                          <Clock size={12} /> Unverified
                        </span>
                      )}
                    </td>

                    {/* Account Status */}
                    <td className="py-4 px-4">
                      {student.accountStatus === 'approved' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-success bg-success-soft px-2.5 py-0.5 rounded-full text-[11px]">
                          <CheckCircle2 size={12} /> Approved
                        </span>
                      )}
                      {student.accountStatus === 'pending' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full text-[11px]">
                          <Clock size={12} /> Pending Review
                        </span>
                      )}
                      {student.accountStatus === 'rejected' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-danger bg-danger-soft px-2.5 py-0.5 rounded-full text-[11px]">
                          <XCircle size={12} /> Rejected
                        </span>
                      )}
                      {student.accountStatus === 'suspended' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-danger bg-danger-soft px-2.5 py-0.5 rounded-full text-[11px]">
                          <AlertTriangle size={12} /> Suspended
                        </span>
                      )}
                      {student.statusReason && (
                        <p className="mt-1 text-[10px] text-muted max-w-xs truncate" title={student.statusReason}>
                          Note: {student.statusReason}
                        </p>
                      )}
                    </td>

                    {/* Action Controls */}
                    <td className="py-4 px-4 sm:px-6 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {student.accountStatus !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(student._id, 'approved')}
                            disabled={actionLoadingId === student._id}
                            className="rounded bg-success px-2.5 py-1 font-semibold text-white hover:bg-success/90 transition text-[11px] disabled:opacity-50"
                            title="Approve for examinations"
                          >
                            Approve
                          </button>
                        )}

                        {student.accountStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => openActionModal(student, 'reject')}
                            disabled={actionLoadingId === student._id}
                            className="rounded border border-danger/40 bg-white px-2.5 py-1 font-semibold text-danger hover:bg-danger-soft transition text-[11px] disabled:opacity-50"
                            title="Reject enrollment"
                          >
                            Reject
                          </button>
                        )}

                        {student.accountStatus === 'approved' && (
                          <button
                            type="button"
                            onClick={() => openActionModal(student, 'suspend')}
                            disabled={actionLoadingId === student._id}
                            className="rounded border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-50 transition text-[11px] disabled:opacity-50"
                            title="Suspend account"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* REJECTION / SUSPENSION REASON MODAL */}
      {modalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h3 className="font-serif text-lg font-bold text-navy-950">
                {modalAction === 'reject' ? 'Reject Student Enrollment' : 'Suspend Student Account'}
              </h3>
              <button
                type="button"
                onClick={() => setModalStudent(null)}
                className="text-muted hover:text-navy-950"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-lg bg-surface p-3 text-xs">
                <p className="font-semibold text-navy-950">{modalStudent.name}</p>
                <p className="text-muted">{modalStudent.email} &bull; Roll: {modalStudent.studentId || 'N/A'}</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">
                  Reason for {modalAction === 'reject' ? 'Rejection' : 'Suspension'}:
                </label>
                <textarea
                  rows={3}
                  value={modalReason}
                  onChange={(e) => setModalReason(e.target.value)}
                  placeholder="Provide an explanation visible to the student upon login..."
                  className="w-full rounded-md border border-line p-2.5 text-xs text-navy-950 outline-none focus:border-navy-900"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalStudent(null)}
                className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-surface transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  handleUpdateStatus(
                    modalStudent._id,
                    modalAction === 'reject' ? 'rejected' : 'suspended',
                    modalReason
                  )
                }
                disabled={actionLoadingId === modalStudent._id}
                className={`rounded-lg px-4 py-2 text-xs font-semibold text-white transition ${
                  modalAction === 'reject'
                    ? 'bg-danger hover:bg-red-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {modalAction === 'reject' ? 'Confirm Rejection' : 'Confirm Suspension'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
