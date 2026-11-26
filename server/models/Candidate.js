const mongoose = require('mongoose');

const candidateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Candidate name is required'],
    trim: true,
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
  },
  designation: {
    type: String,
    trim: true,
    default: 'Member',
  },
  unitId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Unit',
    required: [true, 'Unit is required'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

candidateSchema.index({ unitId: 1, name: 1 });

module.exports = mongoose.model('Candidate', candidateSchema);
