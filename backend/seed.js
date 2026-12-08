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

    // 1. Seed Hubs
    for (const hubData of SAMPLE_HUBS) {
      await Hub.findOneAndUpdate(
        { name: hubData.name, pincode: hubData.pincode },
        { $setOnInsert: hubData },
        { upsert: true, new: true, runValidators: true }
      );
    }

    // 2. Seed Users (Customer, Agent, Admin)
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

    // 3. Seed Sample Parcels for the default customer
    const customer = await Customer.findOne({ email: 'customer@swiftparcel.com' });
    const anandHub = await Hub.findOne({ name: 'Anand Central Hub' });
    const ahmedabadHub = await Hub.findOne({ name: 'Ahmedabad West Hub' });

    if (customer && anandHub && ahmedabadHub) {
      const sampleParcels = [
        {
          trackingId: 'SP20260001',
          customerId: customer._id,
          originHubId: anandHub._id,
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
          destinationCity: 'Rajkot',
          weightKg: 4,
          serviceType: 'standard',
          charge: 130,
          status: 'in-transit'
        }
      ];

      for (const parcelData of sampleParcels) {
        await Parcel.findOneAndUpdate(
          { trackingId: parcelData.trackingId },
          { $setOnInsert: parcelData },
          { upsert: true, new: true, runValidators: true }
        );
      }
    }

    const [hubs, users, parcels] = await Promise.all([
      Hub.find().sort({ name: 1 }),
      Customer.find().sort({ role: 1 }),
      Parcel.find().sort({ createdAt: -1 })
    ]);

    console.log(`Seed complete -> Hubs: ${hubs.length}, Customers/Users: ${users.length}, Parcels: ${parcels.length}`);
    users.forEach((u) => {
      console.log(`User: ${u.email} | role=${u.role} | _id=${u._id}`);
    });
    hubs.forEach((h) => {
      console.log(`Hub: ${h.name} (${h.city}, ${h.pincode}) | operational=${h.isOperational} | _id=${h._id}`);
    });
    parcels.forEach((p) => {
      console.log(`Parcel: ${p.trackingId} | dest=${p.destinationCity} | status=${p.status} | charge=₹${p.charge}`);
    });
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
