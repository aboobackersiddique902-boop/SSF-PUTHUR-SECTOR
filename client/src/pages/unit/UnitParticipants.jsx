import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Download,
  Printer,
  Filter,
  CheckCircle2,
  XCircle,
  MinusCircle,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { downloadCSV, printReport } from '../../utils/exportUtils';

export const UnitParticipants = () => {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState([]);
  const [attendanceDocs, setAttendanceDocs] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEventKey, setSelectedEventKey] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [candRes, attRes, evRes] = await Promise.all([
          api.get('/candidates'),
          api.get('/attendance'),
          api.get('/attendance/events'),
        ]);
        setCandidates(candRes.data);
        setAttendanceDocs(attRes.data);
        setEvents(evRes.data);
        if (evRes.data.length > 0) {
          setSelectedEventKey(`${evRes.data[0].eventName}__${evRes.data[0].date}`);
        }
      } catch (err) {
        console.error('Failed to load unit participants:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const activeSession = useMemo(() => {
    if (!selectedEventKey) return null;
    const [eventName, date] = selectedEventKey.split('__');
    return attendanceDocs.find((d) => d.eventName === eventName && d.date === date) || null;
  }, [attendanceDocs, selectedEventKey]);

  const statusMap = useMemo(() => {
    const map = new Map();
    if (activeSession) {
      for (const rec of activeSession.records) {
        const cid = rec.candidateId?._id || rec.candidateId;
        map.set(String(cid), rec.status);
      }
    }
    return map;
  }, [activeSession]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return candidates
      .map((c) => ({
        ...c,
        status: statusMap.get(String(c._id)) || 'Not Marked',
      }))
      .filter((row) => {
        const matchesSearch =
          !q ||
          row.name.toLowerCase().includes(q) ||
          row.phone.toLowerCase().includes(q) ||
          (row.designation || '').toLowerCase().includes(q);
        const matchesStatus = statusFilter === 'All' || row.status === statusFilter;
        return matchesSearch && matchesStatus;
      });
  }, [candidates, statusMap, searchTerm, statusFilter]);

  const handleExportCSV = () => {
    const eventLabel = activeSession
      ? `${activeSession.eventName}_${activeSession.date}`
      : 'All_Members';
    const filename = `${user?.unit?.unitCode || 'UNIT'}_Attendance_${eventLabel}.csv`.replace(
      /\s+/g,
      '_'
    );

    const headers = ['Candidate Name', 'Phone', 'Designation', 'Unit', 'Event', 'Date', 'Status'];
    const rows = filteredRows.map((r) => [
      r.name,
      r.phone,
      r.designation || 'Member',
      user?.unit?.unitName || '',
      activeSession?.eventName || 'N/A',
      activeSession?.date || 'N/A',
      r.status,
    ]);

    downloadCSV(filename, headers, rows);
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Unit Participant List & Attendance
          </h2>
          <p className="text-sm text-slate-500">
            {user?.unit?.unitName} ({user?.unit?.unitCode}) — Read-only directory and attendance
            status
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={printReport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-semibold shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, phone, or designation..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="relative">
          <Filter className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <select
            value={selectedEventKey}
            onChange={(e) => setSelectedEventKey(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All Members (No Event Filter)</option>
            {events.map((ev) => {
              const key = `${ev.eventName}__${ev.date}`;
              return (
                <option key={key} value={key}>
                  {ev.eventName} ({ev.date})
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="All">Status: All</option>
            <option value="Present">Status: Present</option>
            <option value="Absent">Status: Absent</option>
            <option value="Not Marked">Status: Not Marked</option>
          </select>
        </div>
      </div>

      {/* Print Header */}
      <div className="hidden print-only mb-4">
        <h2 className="text-lg font-bold">
          SSF Puthoor Sector — {user?.unit?.unitName} Attendance Report
        </h2>
        <p className="text-xs text-slate-600">
          {activeSession
            ? `Event: ${activeSession.eventName} | Date: ${activeSession.date}`
            : 'All Unit Members'}
        </p>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredRows.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No matching participants found for the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">#</th>
                  <th className="py-3.5 px-6">Member Name</th>
                  <th className="py-3.5 px-6">Phone</th>
                  <th className="py-3.5 px-6">Designation</th>
                  <th className="py-3.5 px-6">Attendance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRows.map((member, idx) => (
                  <tr key={member._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 text-slate-400 font-medium">{idx + 1}</td>
                    <td className="py-3.5 px-6 font-semibold text-slate-800">{member.name}</td>
                    <td className="py-3.5 px-6 text-slate-600 font-mono text-xs">{member.phone}</td>
                    <td className="py-3.5 px-6 text-slate-600">{member.designation || 'Member'}</td>
                    <td className="py-3.5 px-6">
                      {member.status === 'Present' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Present
                        </span>
                      )}
                      {member.status === 'Absent' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          <XCircle className="w-3.5 h-3.5" />
                          Absent
                        </span>
                      )}
                      {member.status === 'Not Marked' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                          <MinusCircle className="w-3.5 h-3.5" />
                          Not Marked
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
