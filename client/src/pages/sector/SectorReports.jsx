import { useEffect, useMemo, useState } from 'react';
import { Download, Printer, Filter, FileBarChart2, RotateCcw } from 'lucide-react';
import api from '../../api/axios';
import { downloadCSV, printReport } from '../../utils/exportUtils';

export const SectorReports = () => {
  const [units, setUnits] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [unitFilter, setUnitFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [unitsRes, attRes] = await Promise.all([api.get('/units'), api.get('/attendance')]);
        setUnits(unitsRes.data);
        setSessions(attRes.data);
      } catch (err) {
        console.error('Failed to load reports:', err);
      } finally {
        setLoading(false);
      }
    };
    loadInitial();
  }, []);

  const distinctEvents = useMemo(() => {
    return Array.from(new Set(sessions.map((s) => s.eventName)));
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const matchesUnit = !unitFilter || String(s.unitId?._id) === unitFilter;
      const matchesDate = !dateFilter || s.date === dateFilter;
      const matchesEvent = !eventFilter || s.eventName === eventFilter;
      return matchesUnit && matchesDate && matchesEvent;
    });
  }, [sessions, unitFilter, dateFilter, eventFilter]);

  const handleExportConsolidatedCSV = () => {
    const headers = [
      'Event Name',
      'Date',
      'Unit Name',
      'Unit Code',
      'Candidate Name',
      'Phone',
      'Designation',
      'Status',
    ];

    const rows = [];
    for (const s of filteredSessions) {
      for (const rec of s.records) {
        if (!rec.candidateId) continue;
        rows.push([
          s.eventName,
          s.date,
          s.unitId?.unitName || '',
          s.unitId?.unitCode || '',
          rec.candidateId.name || '',
          rec.candidateId.phone || '',
          rec.candidateId.designation || 'Member',
          rec.status,
        ]);
      }
    }

    const suffix = dateFilter || 'All_Dates';
    downloadCSV(`SSF_Puthoor_Sector_Report_${suffix}.csv`, headers, rows);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Consolidated Attendance Reports
          </h2>
          <p className="text-sm text-slate-500">
            Filter unit-wise or date-wise attendance sessions and export consolidated CSV or print
            reports.
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2.5">
          <button
            onClick={handleExportConsolidatedCSV}
            disabled={filteredSessions.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-semibold shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={printReport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-semibold shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative">
          <Filter className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All Units</option>
            {units.map((u) => (
              <option key={u._id} value={u._id}>
                {u.unitName} ({u.unitCode})
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All Events</option>
            {distinctEvents.map((ev) => (
              <option key={ev} value={ev}>
                {ev}
              </option>
            ))}
          </select>
        </div>

        <div>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setUnitFilter('');
            setEventFilter('');
            setDateFilter('');
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Filters</span>
        </button>
      </div>

      {/* Print Heading */}
      <div className="hidden print-only mb-4">
        <h2 className="text-lg font-bold">SSF Puthoor Sector — Consolidated Attendance Report</h2>
      </div>

      {/* Report Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
          <FileBarChart2 className="w-5 h-5 text-teal-700" />
          <h3 className="font-bold text-slate-900">
            Attendance Sessions ({filteredSessions.length})
          </h3>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No attendance records match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Date</th>
                  <th className="py-3.5 px-6">Event Name</th>
                  <th className="py-3.5 px-6">Unit</th>
                  <th className="py-3.5 px-6">Total Marked</th>
                  <th className="py-3.5 px-6">Present</th>
                  <th className="py-3.5 px-6">Absent</th>
                  <th className="py-3.5 px-6">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSessions.map((s) => {
                  const present = s.records.filter((r) => r.status === 'Present').length;
                  const absent = s.records.filter((r) => r.status === 'Absent').length;
                  const total = present + absent;
                  const pct = total > 0 ? Math.round((present / total) * 100) : 0;

                  return (
                    <tr key={s._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 font-mono text-xs text-slate-700">{s.date}</td>
                      <td className="py-3.5 px-6 font-semibold text-slate-800">{s.eventName}</td>
                      <td className="py-3.5 px-6 text-slate-700">
                        {s.unitId?.unitName}{' '}
                        <span className="text-xs text-slate-400">({s.unitId?.unitCode})</span>
                      </td>
                      <td className="py-3.5 px-6 font-medium text-slate-700">{total}</td>
                      <td className="py-3.5 px-6">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                          {present}
                        </span>
                      </td>
                      <td className="py-3.5 px-6">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                          {absent}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 font-bold text-teal-800">{pct}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
