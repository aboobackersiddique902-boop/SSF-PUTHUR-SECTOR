import { useEffect, useState } from 'react';
import {
  UserPlus,
  ClipboardCheck,
  CheckCheck,
  XCircle,
  Save,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Users,
} from 'lucide-react';
import api from '../../api/axios';

const todayISO = () => new Date().toISOString().split('T')[0];

export const CandidatesAndAttendance = () => {
  const [activeTab, setActiveTab] = useState('attendance');
  const [units, setUnits] = useState([]);
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [candidates, setCandidates] = useState([]);

  // Attendance Marking State
  const [eventName, setEventName] = useState('Sector Executive Meet');
  const [date, setDate] = useState(todayISO());
  const [attendanceMap, setAttendanceMap] = useState({});
  const [savingAttendance, setSavingAttendance] = useState(false);

  // Candidate Registration State
  const [candidateForm, setCandidateForm] = useState({
    name: '',
    phone: '',
    designation: '',
    unitId: '',
  });
  const [savingCandidate, setSavingCandidate] = useState(false);

  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Load units on mount
  useEffect(() => {
    const fetchUnits = async () => {
      try {
        const { data } = await api.get('/units');
        setUnits(data);
        if (data.length > 0) {
          setSelectedUnitId(data[0]._id);
          setCandidateForm((prev) => ({ ...prev, unitId: data[0]._id }));
        }
      } catch (err) {
        console.error('Failed to load units:', err);
      }
    };
    fetchUnits();
  }, []);

  // Load candidates & existing attendance whenever unit/event/date changes
  const fetchUnitCandidatesAndAttendance = async (unitId, evtName, evtDate) => {
    if (!unitId) return;
    try {
      const [candRes, attRes] = await Promise.all([
        api.get('/candidates', { params: { unitId } }),
        api.get('/attendance', {
          params: { unitId, eventName: evtName, date: evtDate },
        }),
      ]);

      const unitCandidates = candRes.data;
      setCandidates(unitCandidates);

      const existingDoc = attRes.data[0];
      const nextMap = {};
      if (existingDoc) {
        const existingStatus = new Map(
          existingDoc.records.map((r) => [String(r.candidateId?._id || r.candidateId), r.status])
        );
        for (const c of unitCandidates) {
          nextMap[c._id] = existingStatus.get(String(c._id)) || 'Present';
        }
      } else {
        for (const c of unitCandidates) {
          nextMap[c._id] = 'Present';
        }
      }
      setAttendanceMap(nextMap);
    } catch (err) {
      console.error('Error loading candidates/attendance:', err);
    }
  };

  useEffect(() => {
    fetchUnitCandidatesAndAttendance(selectedUnitId, eventName, date);
  }, [selectedUnitId, eventName, date]);

  const markAll = (status) => {
    const next = {};
    for (const c of candidates) {
      next[c._id] = status;
    }
    setAttendanceMap(next);
  };

  const handleSaveAttendance = async () => {
    if (!eventName.trim() || !date || !selectedUnitId) {
      setFeedback({ type: 'error', text: 'Please select a unit, event name, and date.' });
      return;
    }
    setFeedback({ type: '', text: '' });
    setSavingAttendance(true);

    try {
      const records = candidates.map((c) => ({
        candidateId: c._id,
        status: attendanceMap[c._id] || 'Present',
      }));
      await api.post('/attendance', {
        eventName: eventName.trim(),
        date,
        unitId: selectedUnitId,
        records,
      });
      setFeedback({
        type: 'success',
        text: `Attendance saved for ${records.length} candidate(s) on ${date}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save attendance.',
      });
    } finally {
      setSavingAttendance(false);
    }
  };

  const handleRegisterCandidate = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    setSavingCandidate(true);

    try {
      await api.post('/candidates', {
        ...candidateForm,
        unitId: candidateForm.unitId || selectedUnitId,
      });
      setFeedback({ type: 'success', text: 'Candidate registered successfully.' });
      setCandidateForm((prev) => ({
        ...prev,
        name: '',
        phone: '',
        designation: '',
      }));
      if ((candidateForm.unitId || selectedUnitId) === selectedUnitId) {
        await fetchUnitCandidatesAndAttendance(selectedUnitId, eventName, date);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to register candidate.',
      });
    } finally {
      setSavingCandidate(false);
    }
  };

  const handleDeleteCandidate = async (cand) => {
    if (!window.confirm(`Remove candidate "${cand.name}"?`)) return;
    try {
      await api.delete(`/candidates/${cand._id}`);
      setFeedback({ type: 'success', text: `Candidate "${cand.name}" removed.` });
      await fetchUnitCandidatesAndAttendance(selectedUnitId, eventName, date);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete candidate.',
      });
    }
  };

  const presentCount = candidates.filter((c) => attendanceMap[c._id] === 'Present').length;
  const absentCount = candidates.length - presentCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Candidates & Attendance Marking
          </h2>
          <p className="text-sm text-slate-500">
            Register unit members and mark event-wise attendance with bulk controls.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 border border-slate-200 self-start">
          <button
            onClick={() => {
              setActiveTab('attendance');
              setFeedback({ type: '', text: '' });
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'attendance'
                ? 'bg-white text-teal-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Mark Attendance</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('register');
              setFeedback({ type: '', text: '' });
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'register'
                ? 'bg-white text-teal-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Register Candidate</span>
          </button>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`p-3.5 rounded-xl border text-sm flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {activeTab === 'attendance' ? (
        <div className="space-y-5">
          {/* Controls Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Select Unit
              </label>
              <select
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {units.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.unitName} ({u.unitCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Event Name
              </label>
              <input
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="e.g. Sector Executive Meet"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Event Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* Bulk Action Bar & Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-sm">
                <span className="font-bold text-slate-800">
                  Candidates ({candidates.length})
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                  Present: {presentCount}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                  Absent: {absentCount}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => markAll('Present')}
                  disabled={candidates.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-50"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark All Present</span>
                </button>
                <button
                  type="button"
                  onClick={() => markAll('Absent')}
                  disabled={candidates.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 disabled:opacity-50"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Mark All Absent</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveAttendance}
                  disabled={savingAttendance || candidates.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white shadow-sm disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingAttendance ? 'Saving...' : 'Save Attendance'}</span>
                </button>
              </div>
            </div>

            {candidates.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No candidates registered under this unit yet. Switch to{' '}
                <button
                  onClick={() => setActiveTab('register')}
                  className="text-teal-700 font-semibold underline"
                >
                  Register Candidate
                </button>{' '}
                to add members.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-6">#</th>
                      <th className="py-3 px-6">Candidate Name</th>
                      <th className="py-3 px-6">Phone</th>
                      <th className="py-3 px-6">Designation</th>
                      <th className="py-3 px-6 text-right">Attendance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {candidates.map((c, idx) => {
                      const status = attendanceMap[c._id] || 'Present';
                      return (
                        <tr key={c._id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-6 text-slate-400">{idx + 1}</td>
                          <td className="py-3.5 px-6 font-semibold text-slate-800">{c.name}</td>
                          <td className="py-3.5 px-6 text-slate-600 font-mono text-xs">{c.phone}</td>
                          <td className="py-3.5 px-6 text-slate-600">
                            {c.designation || 'Member'}
                          </td>
                          <td className="py-3.5 px-6 text-right">
                            <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden">
                              <button
                                type="button"
                                onClick={() =>
                                  setAttendanceMap((prev) => ({ ...prev, [c._id]: 'Present' }))
                                }
                                className={`px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                  status === 'Present'
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                Present
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setAttendanceMap((prev) => ({ ...prev, [c._id]: 'Absent' }))
                                }
                                className={`px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                  status === 'Absent'
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                Absent
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Register Candidate Tab */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
            <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
              <UserPlus className="w-4 h-4 text-teal-700" />
              <span>Register New Candidate</span>
            </h3>

            <form onSubmit={handleRegisterCandidate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Target Unit
                </label>
                <select
                  required
                  value={candidateForm.unitId || selectedUnitId}
                  onChange={(e) => {
                    setCandidateForm({ ...candidateForm, unitId: e.target.value });
                    setSelectedUnitId(e.target.value);
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {units.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.unitName} ({u.unitCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Candidate Name
                </label>
                <input
                  type="text"
                  required
                  value={candidateForm.name}
                  onChange={(e) => setCandidateForm({ ...candidateForm, name: e.target.value })}
                  placeholder="Full name"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={candidateForm.phone}
                  onChange={(e) => setCandidateForm({ ...candidateForm, phone: e.target.value })}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Designation (Optional)
                </label>
                <input
                  type="text"
                  value={candidateForm.designation}
                  onChange={(e) =>
                    setCandidateForm({ ...candidateForm, designation: e.target.value })
                  }
                  placeholder="e.g. Unit Secretary, Campus Wing, Member"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <button
                type="submit"
                disabled={savingCandidate}
                className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {savingCandidate ? 'Registering...' : 'Register Candidate'}
              </button>
            </form>
          </div>

          {/* Registered Candidates in Selected Unit */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-teal-700" />
                <h3 className="font-bold text-slate-900">
                  Unit Candidates ({candidates.length})
                </h3>
              </div>
              <select
                value={selectedUnitId}
                onChange={(e) => {
                  setSelectedUnitId(e.target.value);
                  setCandidateForm((prev) => ({ ...prev, unitId: e.target.value }));
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium bg-white"
              >
                {units.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.unitName}
                  </option>
                ))}
              </select>
            </div>

            {candidates.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No candidates registered in this unit yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-6">Name</th>
                      <th className="py-3 px-6">Phone</th>
                      <th className="py-3 px-6">Designation</th>
                      <th className="py-3 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {candidates.map((c) => (
                      <tr key={c._id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-6 font-semibold text-slate-800">{c.name}</td>
                        <td className="py-3.5 px-6 font-mono text-xs text-slate-600">{c.phone}</td>
                        <td className="py-3.5 px-6 text-slate-600">
                          {c.designation || 'Member'}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <button
                            onClick={() => handleDeleteCandidate(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
