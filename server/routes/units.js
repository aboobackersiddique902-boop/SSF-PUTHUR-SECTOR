const express = require('express');
const Unit = require('../models/Unit');
const User = require('../models/User');
const Candidate = require('../models/Candidate');
const Attendance = require('../models/Attendance');
const { verifyToken, isSectorAdmin, enforceUnitReadOnly } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken, enforceUnitReadOnly);

// GET /api/units - Sector Admin gets all units (with admin username & candidate counts); Unit Admin gets only their unit
router.get('/', async (req, res) => {
  try {
    const query = req.user.role === 'unit_admin' ? { _id: req.user.unitId?._id } : {};
    const units = await Unit.find(query).sort({ unitName: 1 }).lean();

    const unitIds = units.map((u) => u._id);
    const [unitAdmins, candidateCounts] = await Promise.all([
      User.find({ role: 'unit_admin', unitId: { $in: unitIds } })
        .select('username unitId')
        .lean(),
      Candidate.aggregate([
        { $match: { unitId: { $in: unitIds } } },
        { $group: { _id: '$unitId', count: { $sum: 1 } } },
      ]),
    ]);

    const adminMap = new Map(unitAdmins.map((a) => [String(a.unitId), a.username]));
    const countMap = new Map(candidateCounts.map((c) => [String(c._id), c.count]));

    const enriched = units.map((u) => ({
      ...u,
      adminUsername: adminMap.get(String(u._id)) || null,
      candidateCount: countMap.get(String(u._id)) || 0,
    }));

    res.json(enriched);
  } catch (err) {
    console.error('Get units error:', err);
    res.status(500).json({ message: 'Failed to load units.' });
  }
});

// POST /api/units - Sector Admin creates a unit and its Unit Admin login credentials
router.post('/', isSectorAdmin, async (req, res) => {
  try {
    const { unitName, unitCode, username, password } = req.body;

    if (!unitName || !unitCode || !username || !password) {
      return res.status(400).json({
        message: 'Unit name, unit code, admin username, and password are required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existingUnit = await Unit.findOne({
      $or: [
        { unitName: unitName.trim() },
        { unitCode: unitCode.trim().toUpperCase() },
      ],
    });
    if (existingUnit) {
      return res.status(409).json({ message: 'A unit with that name or code already exists.' });
    }

    const existingUser = await User.findOne({ username: username.trim().toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ message: 'That username is already taken.' });
    }

    const unit = await Unit.create({
      unitName: unitName.trim(),
      unitCode: unitCode.trim().toUpperCase(),
    });

    try {
      await User.create({
        username: username.trim().toLowerCase(),
        password,
        role: 'unit_admin',
        unitId: unit._id,
      });
    } catch (userErr) {
      await Unit.findByIdAndDelete(unit._id);
      throw userErr;
    }

    res.status(201).json({
      ...unit.toObject(),
      adminUsername: username.trim().toLowerCase(),
      candidateCount: 0,
    });
  } catch (err) {
    console.error('Create unit error:', err);
    res.status(500).json({ message: 'Failed to create unit.' });
  }
});

// PUT /api/units/:id - Sector Admin updates unit info and/or resets unit admin credentials
router.put('/:id', isSectorAdmin, async (req, res) => {
  try {
    const { unitName, unitCode, username, password } = req.body;
    const unit = await Unit.findById(req.params.id);
    if (!unit) {
      return res.status(404).json({ message: 'Unit not found.' });
    }

    if (unitName) unit.unitName = unitName.trim();
    if (unitCode) unit.unitCode = unitCode.trim().toUpperCase();
    await unit.save();

    let unitAdmin = await User.findOne({ role: 'unit_admin', unitId: unit._id });
    if (username || password) {
      if (unitAdmin) {
        if (username && username.trim().toLowerCase() !== unitAdmin.username) {
          const dup = await User.findOne({ username: username.trim().toLowerCase() });
          if (dup) {
            return res.status(409).json({ message: 'That username is already taken.' });
          }
          unitAdmin.username = username.trim().toLowerCase();
        }
        if (password) {
          if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters.' });
          }
          unitAdmin.password = password;
        }
        await unitAdmin.save();
      } else if (username && password) {
        if (password.length < 6) {
          return res.status(400).json({ message: 'Password must be at least 6 characters.' });
        }
        unitAdmin = await User.create({
          username: username.trim().toLowerCase(),
          password,
          role: 'unit_admin',
          unitId: unit._id,
        });
      }
    }

    res.json({
      ...unit.toObject(),
      adminUsername: unitAdmin ? unitAdmin.username : null,
    });
  } catch (err) {
    console.error('Update unit error:', err);
    res.status(500).json({ message: 'Failed to update unit.' });
  }
});

// DELETE /api/units/:id - Sector Admin deletes unit and associated records
router.delete('/:id', isSectorAdmin, async (req, res) => {
  try {
    const unit = await Unit.findById(req.params.id);
    if (!unit) {
      return res.status(404).json({ message: 'Unit not found.' });
    }

    await Promise.all([
      User.deleteMany({ unitId: unit._id, role: 'unit_admin' }),
      Candidate.deleteMany({ unitId: unit._id }),
      Attendance.deleteMany({ unitId: unit._id }),
      Unit.findByIdAndDelete(unit._id),
    ]);

    res.json({ message: 'Unit and all associated records deleted successfully.' });
  } catch (err) {
    console.error('Delete unit error:', err);
    res.status(500).json({ message: 'Failed to delete unit.' });
  }
});

module.exports = router;
