const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Unit = require('./models/Unit');
const User = require('./models/User');
const Candidate = require('./models/Candidate');
const Attendance = require('./models/Attendance');

const seedDatabase = async () => {
  await connectDB();

  try {
    console.log('Clearing existing SSF Puthoor Sector data...');
    await Promise.all([
      Attendance.deleteMany({}),
      Candidate.deleteMany({}),
      User.deleteMany({}),
      Unit.deleteMany({}),
    ]);

    console.log('Creating sample Units...');
    const units = await Unit.insertMany([
      { unitName: 'Unit A - Puthoor Town', unitCode: 'PTR-A' },
      { unitName: 'Unit B - Pallikkunnu', unitCode: 'PTR-B' },
      { unitName: 'Unit C - Chenakkal', unitCode: 'PTR-C' },
    ]);

    const [unitA, unitB, unitC] = units;

    console.log('Creating Sector Admin and Unit Admin accounts...');
    await User.create([
      {
        username: 'sector_admin',
        password: 'Password@123',
        role: 'sector_admin',
        unitId: null,
      },
      {
        username: 'unit_a',
        password: 'Password@123',
        role: 'unit_admin',
        unitId: unitA._id,
      },
      {
        username: 'unit_b',
        password: 'Password@123',
        role: 'unit_admin',
        unitId: unitB._id,
      },
      {
        username: 'unit_c',
        password: 'Password@123',
        role: 'unit_admin',
        unitId: unitC._id,
      },
    ]);

    console.log('Registering sample candidates...');
    const candidatesA = await Candidate.insertMany([
      { name: 'Muhammed Ashique', phone: '9847123401', designation: 'Unit President', unitId: unitA._id },
      { name: 'Salmanul Faris', phone: '9847123402', designation: 'Unit Secretary', unitId: unitA._id },
      { name: 'Ramees Ali', phone: '9847123403', designation: 'Unit Treasurer', unitId: unitA._id },
      { name: 'Shamil Rahman', phone: '9847123404', designation: 'Campus Wing', unitId: unitA._id },
      { name: 'Adil Muhammed', phone: '9847123405', designation: 'Member', unitId: unitA._id },
      { name: 'Fasil K', phone: '9847123406', designation: 'Member', unitId: unitA._id },
    ]);

    const candidatesB = await Candidate.insertMany([
      { name: 'Nabeel Ahmed', phone: '9847223401', designation: 'Unit President', unitId: unitB._id },
      { name: 'Shafeeq T', phone: '9847223402', designation: 'Unit Secretary', unitId: unitB._id },
      { name: 'Junaid P', phone: '9847223403', designation: 'Member', unitId: unitB._id },
      { name: 'Afsal V', phone: '9847223404', designation: 'Member', unitId: unitB._id },
      { name: 'Sinan M', phone: '9847223405', designation: 'Member', unitId: unitB._id },
    ]);

    const candidatesC = await Candidate.insertMany([
      { name: 'Rashid K P', phone: '9847323401', designation: 'Unit President', unitId: unitC._id },
      { name: 'Hisham C', phone: '9847323402', designation: 'Unit Secretary', unitId: unitC._id },
      { name: 'Anas P', phone: '9847323403', designation: 'Member', unitId: unitC._id },
      { name: 'Nihal K', phone: '9847323404', designation: 'Member', unitId: unitC._id },
    ]);

    console.log('Recording sample attendance sessions...');
    await Attendance.insertMany([
      {
        eventName: 'Sector Executive Meet',
        date: '2026-11-20',
        unitId: unitA._id,
        records: candidatesA.map((c, idx) => ({
          candidateId: c._id,
          status: idx === 4 ? 'Absent' : 'Present',
        })),
      },
      {
        eventName: 'Sector Executive Meet',
        date: '2026-11-20',
        unitId: unitB._id,
        records: candidatesB.map((c, idx) => ({
          candidateId: c._id,
          status: idx >= 3 ? 'Absent' : 'Present',
        })),
      },
      {
        eventName: 'Sector Executive Meet',
        date: '2026-11-20',
        unitId: unitC._id,
        records: candidatesC.map((c, idx) => ({
          candidateId: c._id,
          status: idx === 3 ? 'Absent' : 'Present',
        })),
      },
      {
        eventName: 'Weekly Study Circle',
        date: '2026-11-24',
        unitId: unitA._id,
        records: candidatesA.map((c, idx) => ({
          candidateId: c._id,
          status: idx === 2 || idx === 5 ? 'Absent' : 'Present',
        })),
      },
      {
        eventName: 'Weekly Study Circle',
        date: '2026-11-24',
        unitId: unitB._id,
        records: candidatesB.map((c, idx) => ({
          candidateId: c._id,
          status: idx === 4 ? 'Absent' : 'Present',
        })),
      },
    ]);

    console.log('\nSeed completed successfully!');
    console.log('-------------------------------------------');
    console.log('Sector Admin -> username: sector_admin | password: Password@123');
    console.log('Unit A Admin -> username: unit_a       | password: Password@123');
    console.log('Unit B Admin -> username: unit_b       | password: Password@123');
    console.log('Unit C Admin -> username: unit_c       | password: Password@123');
    console.log('-------------------------------------------');
  } catch (err) {
    console.error('Seed error:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
