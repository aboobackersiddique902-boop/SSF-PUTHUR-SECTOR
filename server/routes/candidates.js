const express = require('express');
const Candidate = require('../models/Candidate');
const Attendance = require('../models/Attendance');
const { verifyToken, isSectorAdmin, enforceUnitReadOnly } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken, enforceUnitReadOnly);

// GET /api/candidates - Scoped to unit for unit_admin; filterable by unitId/search for sector_admin
router.get('/', async (req, res) => {
  try {
    const { unitId, search } = req.query;
    const filter = {};

    if (req.user.role === 'unit_admin') {
      filter.unitId = req.user.unitId?._id;
    } else if (unitId) {
      filter.unitId = unitId;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { phone: regex }, { designation: regex }];
    }

    const candidates = await Candidate.find(filter)
      .populate('unitId', 'unitName unitCode')
      .sort({ name: 1 })
      .lean();

    res.json(candidates);
  } catch (err) {
    console.error('Get candidates error:', err);
    res.status(500).json({ message: 'Failed to fetch candidates.' });
  }
});

// POST /api/candidates - Sector Admin only
router.post('/', isSectorAdmin, async (req, res) => {
  try {
    const { name, phone, designation, unitId } = req.body;
    if (!name || !phone || !unitId) {
      return res.status(400).json({ message: 'Name, phone, and unit are required.' });
    }

    const candidate = await Candidate.create({
      name: name.trim(),
      phone: phone.trim(),
      designation: designation ? designation.trim() : 'Member',
      unitId,
    });

    const populated = await candidate.populate('unitId', 'unitName unitCode');
    res.status(201).json(populated);
  } catch (err) {
    console.error('Create candidate error:', err);
    res.status(500).json({ message: 'Failed to register candidate.' });
  }
});

// PUT /api/candidates/:id - Sector Admin only
router.put('/:id', isSectorAdmin, async (req, res) => {
  try {
    const { name, phone, designation, unitId } = req.body;
    const candidate = await Candidate.findByIdAndUpdate(
      req.params.id,
      {
        ...(name && { name: name.trim() }),
        ...(phone && { phone: phone.trim() }),
        ...(designation !== undefined && { designation: designation.trim() || 'Member' }),
        ...(unitId && { unitId }),
      },
      { new: true, runValidators: true }
    ).populate('unitId', 'unitName unitCode');

    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found.' });
    }

    res.json(candidate);
  } catch (err) {
    console.error('Update candidate error:', err);
    res.status(500).json({ message: 'Failed to update candidate.' });
  }
});

// DELETE /api/candidates/:id - Sector Admin only
router.delete('/:id', isSectorAdmin, async (req, res) => {
  try {
    const candidate = await Candidate.findByIdAndDelete(req.params.id);
    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found.' });
    }

    await Attendance.updateMany(
      { 'records.candidateId': candidate._id },
      { $pull: { records: { candidateId: candidate._id } } }
    );

    res.json({ message: 'Candidate removed successfully.' });
  } catch (err) {
    console.error('Delete candidate error:', err);
    res.status(500).json({ message: 'Failed to delete candidate.' });
  }
});

module.exports = router;
