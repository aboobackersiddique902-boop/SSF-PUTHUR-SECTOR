const express = require('express');
const Attendance = require('../models/Attendance');
const Candidate = require('../models/Candidate');
const Unit = require('../models/Unit');
const { verifyToken, isSectorAdmin, enforceUnitReadOnly } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken, enforceUnitReadOnly);

// GET /api/attendance/events - Distinct events and dates for filter dropdowns
router.get('/events', async (req, res) => {
  try {
    const match = {};
    if (req.user.role === 'unit_admin') {
      match.unitId = req.user.unitId?._id;
    } else if (req.query.unitId) {
      match.unitId = req.query.unitId;
    }

    const docs = await Attendance.find(match)
      .select('eventName date')
      .sort({ date: -1, eventName: 1 })
      .lean();

    const seen = new Set();
    const events = [];
    for (const d of docs) {
      const key = `${d.eventName}__${d.date}`;
      if (!seen.has(key)) {
        seen.add(key);
        events.push({ eventName: d.eventName, date: d.date });
      }
    }

    res.json(events);
  } catch (err) {
    console.error('Get events error:', err);
    res.status(500).json({ message: 'Failed to load events.' });
  }
});

// GET /api/attendance/summary - Aggregated stats for Sector Admin or Unit-specific stats for Unit Admin
router.get('/summary', async (req, res) => {
  try {
    const { eventName, date } = req.query;

    if (req.user.role === 'unit_admin') {
      const unitId = req.user.unitId?._id;
      const totalMembers = await Candidate.countDocuments({ unitId });

      const attFilter = { unitId };
      if (eventName) attFilter.eventName = eventName;
      if (date) attFilter.date = date;

      // Latest attendance session if no specific filter is provided
      const sessions = await Attendance.find(attFilter).sort({ date: -1, updatedAt: -1 }).lean();
      const targetSession = sessions[0] || null;

      let presentCount = 0;
      let absentCount = 0;
      if (targetSession) {
        for (const r of targetSession.records) {
          if (r.status === 'Present') presentCount += 1;
          else if (r.status === 'Absent') absentCount += 1;
        }
      }

      return res.json({
        role: 'unit_admin',
        unit: req.user.unitId,
        totalMembers,
        presentCount,
        absentCount,
        attendancePercentage:
          presentCount + absentCount > 0
            ? Math.round((presentCount / (presentCount + absentCount)) * 100)
            : 0,
        activeEvent: targetSession
          ? { eventName: targetSession.eventName, date: targetSession.date }
          : null,
        totalSessions: sessions.length,
      });
    }

    // Sector Admin master summary
    const [units, candidates, attendanceDocs] = await Promise.all([
      Unit.find().sort({ unitName: 1 }).lean(),
      Candidate.find().select('unitId').lean(),
      Attendance.find({
        ...(eventName && { eventName }),
        ...(date && { date }),
      })
        .sort({ date: -1 })
        .lean(),
    ]);

    const candidateCountByUnit = new Map();
    for (const c of candidates) {
      const key = String(c.unitId);
      candidateCountByUnit.set(key, (candidateCountByUnit.get(key) || 0) + 1);
    }

    let totalPresent = 0;
    let totalMarked = 0;
    const unitStatsMap = new Map();

    for (const u of units) {
      unitStatsMap.set(String(u._id), {
        unitId: u._id,
        unitName: u.unitName,
        unitCode: u.unitCode,
        totalCandidates: candidateCountByUnit.get(String(u._id)) || 0,
        presentCount: 0,
        absentCount: 0,
        sessionsCount: 0,
      });
    }

    for (const doc of attendanceDocs) {
      const uStat = unitStatsMap.get(String(doc.unitId));
      if (!uStat) continue;
      uStat.sessionsCount += 1;
      for (const rec of doc.records) {
        totalMarked += 1;
        if (rec.status === 'Present') {
          totalPresent += 1;
          uStat.presentCount += 1;
        } else {
          uStat.absentCount += 1;
        }
      }
    }

    const unitBreakdown = Array.from(unitStatsMap.values()).map((u) => {
      const marked = u.presentCount + u.absentCount;
      return {
        ...u,
        attendancePercentage: marked > 0 ? Math.round((u.presentCount / marked) * 100) : 0,
      };
    });

    res.json({
      role: 'sector_admin',
      totalUnits: units.length,
      totalCandidates: candidates.length,
      totalSessions: attendanceDocs.length,
      totalPresent,
      totalAbsent: totalMarked - totalPresent,
      overallAttendancePercentage:
        totalMarked > 0 ? Math.round((totalPresent / totalMarked) * 100) : 0,
      unitBreakdown,
    });
  } catch (err) {
    console.error('Get summary error:', err);
    res.status(500).json({ message: 'Failed to load attendance summary.' });
  }
});

// GET /api/attendance - Filterable attendance records
router.get('/', async (req, res) => {
  try {
    const { unitId, eventName, date } = req.query;
    const filter = {};

    if (req.user.role === 'unit_admin') {
      filter.unitId = req.user.unitId?._id;
    } else if (unitId) {
      filter.unitId = unitId;
    }

    if (eventName && eventName.trim()) {
      filter.eventName = eventName.trim();
    }
    if (date && date.trim()) {
      filter.date = date.trim();
    }

    const docs = await Attendance.find(filter)
      .populate('unitId', 'unitName unitCode')
      .populate('records.candidateId', 'name phone designation')
      .sort({ date: -1, eventName: 1 })
      .lean();

    res.json(docs);
  } catch (err) {
    console.error('Get attendance error:', err);
    res.status(500).json({ message: 'Failed to fetch attendance records.' });
  }
});

// POST /api/attendance - Sector Admin marks or updates attendance for an event/date/unit
router.post('/', isSectorAdmin, async (req, res) => {
  try {
    const { eventName, date, unitId, records } = req.body;

    if (!eventName || !date || !unitId || !Array.isArray(records)) {
      return res.status(400).json({
        message: 'Event name, date, unit, and attendance records array are required.',
      });
    }

    const sanitizedRecords = records
      .filter((r) => r.candidateId && ['Present', 'Absent'].includes(r.status))
      .map((r) => ({ candidateId: r.candidateId, status: r.status }));

    const doc = await Attendance.findOneAndUpdate(
      {
        eventName: eventName.trim(),
        date: date.trim(),
        unitId,
      },
      {
        eventName: eventName.trim(),
        date: date.trim(),
        unitId,
        records: sanitizedRecords,
        updatedAt: new Date(),
      },
      { upsert: true, new: true, runValidators: true }
    )
      .populate('unitId', 'unitName unitCode')
      .populate('records.candidateId', 'name phone designation');

    res.status(200).json(doc);
  } catch (err) {
    console.error('Save attendance error:', err);
    res.status(500).json({ message: 'Failed to save attendance.' });
  }
});

module.exports = router;
