require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Customer = require('./models/Customer');
const Hub = require('./models/Hub');
const Parcel = require('./models/Parcel');

const SAMPLE_HUBS = [
  {
    name: 'Anand Central Hub',
    city: 'Anand',
    pincode: '388001',
    isOperational: true
  },
  {
    name: 'Ahmedabad West Hub',
    city: 'Ahmedabad',
    pincode: '380015',
    isOperational: true
  },
  {
    name: 'Vadodara South Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false
  }
];

const SAMPLE_USERS = [
  {
    name: 'Aarav Patel',
    email: 'customer@swiftparcel.com',
    passwordPlain: 'Customer@123',
    phone: '9876543210',
    role: 'customer'
  },
  {
    name: 'Riya Shah',
    email: 'agent@swiftparcel.com',
    passwordPlain: 'Agent@123',
    phone: '9876501234',
    role: 'agent'
  },
  {
    name: 'Karan Verma',
    email: 'agent2@swiftparcel.com',
    passwordPlain: 'Agent@123',
    phone: '9876505678',
    role: 'agent'
  },
  {
    name: 'Vikram Mehta',
    email: 'admin@swiftparcel.com',
    passwordPlain: 'Admin@123',
    phone: '9876598765',
    role: 'admin'
  }
];

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    for (const hubData of SAMPLE_HUBS) {
      await Hub.findOneAndUpdate(
        { name: hubData.name, pincode: hubData.pincode },
        { $setOnInsert: hubData },
        { upsert: true, new: true, runValidators: true }
      );
    }

    for (const userData of SAMPLE_USERS) {
      const hashedPassword = await bcrypt.hash(userData.passwordPlain, 10);
      await Customer.findOneAndUpdate(
        { email: userData.email },
        {
          $setOnInsert: {
            name: userData.name,
            email: userData.email,
            password: hashedPassword,
            phone: userData.phone,
            role: userData.role
          }
        },
        { upsert: true, new: true, runValidators: true }
      );
    }

    const customer = await Customer.findOne({ email: 'customer@swiftparcel.com' });
    const agent1 = await Customer.findOne({ email: 'agent@swiftparcel.com' });
    const agent2 = await Customer.findOne({ email: 'agent2@swiftparcel.com' });
    const anandHub = await Hub.findOne({ name: 'Anand Central Hub' });
    const ahmedabadHub = await Hub.findOne({ name: 'Ahmedabad West Hub' });

    if (customer && agent1 && agent2 && anandHub && ahmedabadHub) {
      const sampleParcels = [
        {
          trackingId: 'SP20260001',
          customerId: customer._id,
          originHubId: anandHub._id,
          assignedAgentId: agent1._id,
          destinationCity: 'Surat',
          weightKg: 2,
          serviceType: 'express',
          charge: 135,
          status: 'booked'
        },
        {
          trackingId: 'SP20260002',
          customerId: customer._id,
          originHubId: ahmedabadHub._id,
          assignedAgentId: agent2._id,
          destinationCity: 'Rajkot',
          weightKg: 4,
          serviceType: 'standard',
          charge: 130,
          status: 'in-transit'
        },
        {
          trackingId: 'SP20260003',
          customerId: customer._id,
          originHubId: anandHub._id,
          assignedAgentId: agent1._id,
          destinationCity: 'Bharuch',
          weightKg: 1.5,
          serviceType: 'express',
          charge: 120,
          status: 'out-for-delivery'
        }
      ];

      for (const parcelData of sampleParcels) {
        await Parcel.findOneAndUpdate(
          { trackingId: parcelData.trackingId },
          { $setOnInsert: parcelData },
          { upsert: true, new: true, runValidators: true }
        );
      }

      // Ensure any previously seeded parcels without an agent get assigned
      await Parcel.updateMany(
        { assignedAgentId: null },
        { $set: { assignedAgentId: agent1._id } }
      );
      await Parcel.updateOne(
        { trackingId: 'SP20260002' },
        { $set: { assignedAgentId: agent2._id } }
      );
    }

    const [hubs, users, parcels] = await Promise.all([
      Hub.find().sort({ name: 1 }),
      Customer.find().sort({ role: 1 }),
      Parcel.find().populate('assignedAgentId', 'name email').sort({ createdAt: -1 })
    ]);

    console.log(
      `Seed complete -> Hubs: ${hubs.length}, Users: ${users.length}, Parcels: ${parcels.length}`
    );
    users.forEach((u) => {
      console.log(`User: ${u.email} | name=${u.name} | role=${u.role}`);
    });
    parcels.forEach((p) => {
      console.log(
        `Parcel: ${p.trackingId} | dest=${p.destinationCity} | status=${p.status} | agent=${p.assignedAgentId?.name || 'Unassigned'}`
      );
    });
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
