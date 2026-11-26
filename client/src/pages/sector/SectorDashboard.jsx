import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Users,
  Percent,
  CalendarCheck,
  Plus,
  ClipboardCheck,
  FileBarChart2,
} from 'lucide-react';
import api from '../../api/axios';
import { StatCard } from '../../components/StatCard';

export const SectorDashboard = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const { data } = await api.get('/attendance/summary');
        setSummary(data);
      } catch (err) {
        console.error('Failed to load sector master dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-teal-800 to-emerald-800 text-white rounded-2xl p-6 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">
            Master Control Center
          </p>
          <h2 className="text-xl sm:text-2xl font-bold mt-1">
            SSF Puthoor Sector — Master Dashboard
          </h2>
          <p className="text-sm text-teal-100 mt-1">
            Aggregated unit statistics, candidate registrations, and sector-wide attendance metrics.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/sector/units"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold border border-white/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Manage Units</span>
          </Link>
          <Link
            to="/sector/attendance"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Mark Attendance</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Units"
          value={summary?.totalUnits ?? 0}
          subtitle="Active units in Puthoor Sector"
          icon={Building2}
          accent="teal"
        />
        <StatCard
          title="Registered Candidates"
          value={summary?.totalCandidates ?? 0}
          subtitle="Across all units"
          icon={Users}
          accent="emerald"
        />
        <StatCard
          title="Overall Attendance"
          value={`${summary?.overallAttendancePercentage ?? 0}%`}
          subtitle={`${summary?.totalPresent ?? 0} present / ${
            (summary?.totalPresent ?? 0) + (summary?.totalAbsent ?? 0)
          } marked`}
          icon={Percent}
          accent="amber"
        />
        <StatCard
          title="Attendance Sessions"
          value={summary?.totalSessions ?? 0}
          subtitle="Total unit sessions logged"
          icon={CalendarCheck}
          accent="slate"
        />
      </div>

      {/* Unit-wise Breakdown */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900">Unit-Wise Attendance Breakdown</h3>
            <p className="text-xs text-slate-500">
              Consolidated member counts and cumulative attendance rates per unit
            </p>
          </div>
          <Link
            to="/sector/reports"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900"
          >
            <FileBarChart2 className="w-4 h-4" />
            <span>Full Reports</span>
          </Link>
        </div>

        {!summary?.unitBreakdown?.length ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No units found. Create your first unit in Unit Management.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Unit Name</th>
                  <th className="py-3.5 px-6">Code</th>
                  <th className="py-3.5 px-6">Candidates</th>
                  <th className="py-3.5 px-6">Sessions</th>
                  <th className="py-3.5 px-6">Present / Absent</th>
                  <th className="py-3.5 px-6 w-48">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {summary.unitBreakdown.map((u) => (
                  <tr key={u.unitId} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 font-semibold text-slate-800">{u.unitName}</td>
                    <td className="py-3.5 px-6">
                      <span className="px-2.5 py-0.5 rounded-md bg-teal-50 text-teal-800 font-mono text-xs font-semibold">
                        {u.unitCode}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-medium text-slate-700">
                      {u.totalCandidates}
                    </td>
                    <td className="py-3.5 px-6 text-slate-600">{u.sessionsCount}</td>
                    <td className="py-3.5 px-6">
                      <span className="text-emerald-700 font-semibold">{u.presentCount}</span>
                      <span className="text-slate-400 mx-1">/</span>
                      <span className="text-rose-600 font-semibold">{u.absentCount}</span>
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-teal-600"
                            style={{ width: `${u.attendancePercentage}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-slate-700 w-9 text-right">
                          {u.attendancePercentage}%
                        </span>
                      </div>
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
