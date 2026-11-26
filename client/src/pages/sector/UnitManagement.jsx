import { useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  Pencil,
  Trash2,
  KeyRound,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import api from '../../api/axios';

const initialForm = {
  unitName: '',
  unitCode: '',
  username: '',
  password: '',
};

export const UnitManagement = () => {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(initialForm);
  const [editingUnit, setEditingUnit] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadUnits = async () => {
    try {
      const { data } = await api.get('/units');
      setUnits(data);
    } catch (err) {
      console.error('Failed to load units:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUnits();
  }, []);

  const resetForm = () => {
    setForm(initialForm);
    setEditingUnit(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    setSubmitting(true);

    try {
      if (editingUnit) {
        const payload = {
          unitName: form.unitName,
          unitCode: form.unitCode,
          username: form.username,
          ...(form.password ? { password: form.password } : {}),
        };
        await api.put(`/units/${editingUnit._id}`, payload);
        setFeedback({ type: 'success', text: 'Unit and credentials updated successfully.' });
      } else {
        await api.post('/units', form);
        setFeedback({ type: 'success', text: 'New Unit and Unit Admin login created.' });
      }
      resetForm();
      await loadUnits();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Operation failed. Please check inputs.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (unit) => {
    setEditingUnit(unit);
    setForm({
      unitName: unit.unitName,
      unitCode: unit.unitCode,
      username: unit.adminUsername || '',
      password: '',
    });
    setFeedback({ type: '', text: '' });
  };

  const handleDelete = async (unit) => {
    if (
      !window.confirm(
        `Delete "${unit.unitName}"? This will also delete its Unit Admin login, candidates, and attendance records.`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/units/${unit._id}`);
      setFeedback({ type: 'success', text: `Unit "${unit.unitName}" removed.` });
      if (editingUnit?._id === unit._id) resetForm();
      await loadUnits();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete unit.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
          Unit Management & Credentials
        </h2>
        <p className="text-sm text-slate-500">
          Create and manage Sector Units and assign view-only Unit Admin login credentials.
        </p>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              {editingUnit ? (
                <>
                  <Pencil className="w-4 h-4 text-teal-700" />
                  <span>Edit Unit</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-teal-700" />
                  <span>Add New Unit</span>
                </>
              )}
            </h3>
            {editingUnit && (
              <button
                onClick={resetForm}
                className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Unit Name
              </label>
              <input
                type="text"
                required
                value={form.unitName}
                onChange={(e) => setForm({ ...form, unitName: e.target.value })}
                placeholder="e.g. Unit D - Kottappuram"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Unit Code
              </label>
              <input
                type="text"
                required
                value={form.unitCode}
                onChange={(e) => setForm({ ...form, unitCode: e.target.value })}
                placeholder="e.g. PTR-D"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-teal-800 flex items-center gap-1.5 mb-3">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Unit Admin Login Credentials (View-Only)</span>
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="e.g. unit_d"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    {editingUnit ? 'New Password (leave blank to keep)' : 'Password'}
                  </label>
                  <input
                    type="password"
                    required={!editingUnit}
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={editingUnit ? 'Optional new password' : 'Minimum 6 characters'}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {submitting
                ? 'Saving...'
                : editingUnit
                ? 'Update Unit & Credentials'
                : 'Create Unit & Credentials'}
            </button>
          </form>
        </div>

        {/* Units Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-teal-700" />
              <h3 className="font-bold text-slate-900">Registered Units ({units.length})</h3>
            </div>
          </div>

          {loading ? (
            <div className="p-12 flex justify-center">
              <div className="w-7 h-7 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : units.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No units registered yet. Add a unit using the form.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-6">Unit</th>
                    <th className="py-3.5 px-6">Code</th>
                    <th className="py-3.5 px-6">Admin Username</th>
                    <th className="py-3.5 px-6">Members</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {units.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 font-semibold text-slate-800">{u.unitName}</td>
                      <td className="py-3.5 px-6">
                        <span className="px-2.5 py-0.5 rounded-md bg-teal-50 text-teal-800 font-mono text-xs font-semibold">
                          {u.unitCode}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 font-mono text-xs text-slate-700">
                        {u.adminUsername || '—'}
                      </td>
                      <td className="py-3.5 px-6 text-slate-700 font-medium">
                        {u.candidateCount ?? 0}
                      </td>
                      <td className="py-3.5 px-6 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => startEdit(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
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
    </div>
  );
};
