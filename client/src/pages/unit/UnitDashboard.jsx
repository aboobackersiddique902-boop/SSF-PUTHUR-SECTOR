import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  CalendarDays,
  Eye,
  ArrowRight,
  Percent,
} from 'lucide-react';
import api from '../../api/axios';
import { StatCard } from '../../components/StatCard';
import { useAuth } from '../../context/AuthContext';

export const UnitDashboard = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUnitData = async () => {
      try {
        const [summaryRes, sessionsRes] = await Promise.all([
          api.get('/attendance/summary'),
          api.get('/attendance'),
        ]);
        setSummary(summaryRes.data);
        setSessions(sessionsRes.data);
      } catch (err) {
        console.error('Failed to load unit dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchUnitData();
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
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold mb-2">
            <Eye className="w-3.5 h-3.5" />
            <span>Strictly View-Only Unit Access</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            {user?.unit?.unitName || 'Unit Dashboard'}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Unit Code: <span className="font-semibold text-slate-700">{user?.unit?.unitCode}</span>
            {summary?.activeEvent && (
              <>
                {' '}
                • Latest Session:{' '}
                <span className="font-semibold text-teal-700">
                  {summary.activeEvent.eventName} ({summary.activeEvent.date})
                </span>
              </>
            )}
          </p>
        </div>

        <Link
          to="/unit/participants"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors shrink-0 self-start sm:self-auto"
        >
          <span>View Participant List & Export</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Unit Members"
          value={summary?.totalMembers ?? 0}
          subtitle="Registered in this unit"
          icon={Users}
          accent="teal"
        />
        <StatCard
          title="Present Count"
          value={summary?.presentCount ?? 0}
          subtitle={
            summary?.activeEvent ? `In ${summary.activeEvent.eventName}` : 'Latest recorded event'
          }
          icon={UserCheck}
          accent="emerald"
        />
        <StatCard
          title="Absent Count"
          value={summary?.absentCount ?? 0}
          subtitle={
            summary?.activeEvent ? `On ${summary.activeEvent.date}` : 'Latest recorded event'
          }
          icon={UserX}
          accent="rose"
        />
        <StatCard
          title="Attendance Rate"
          value={`${summary?.attendancePercentage ?? 0}%`}
          subtitle={`Across ${summary?.totalSessions ?? 0} recorded sessions`}
          icon={Percent}
          accent="amber"
        />
      </div>

      {/* Recent Attendance Sessions for this Unit */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-teal-700" />
            <h3 className="font-bold text-slate-800">Unit Attendance History</h3>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {sessions.length} session{sessions.length === 1 ? '' : 's'}
          </span>
        </div>

        {sessions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No attendance sessions have been recorded for your unit yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-6">Event Name</th>
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-6">Present</th>
                  <th className="py-3 px-6">Absent</th>
                  <th className="py-3 px-6">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sessions.map((session) => {
                  const present = session.records.filter((r) => r.status === 'Present').length;
                  const absent = session.records.filter((r) => r.status === 'Absent').length;
                  const total = present + absent;
                  const pct = total > 0 ? Math.round((present / total) * 100) : 0;

                  return (
                    <tr key={session._id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-6 font-semibold text-slate-800">
                        {session.eventName}
                      </td>
                      <td className="py-3.5 px-6 text-slate-600">{session.date}</td>
                      <td className="py-3.5 px-6">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                          {present}
                        </span>
                      </td>
                      <td className="py-3.5 px-6">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                          {absent}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 font-medium text-slate-700">{pct}%</td>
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
