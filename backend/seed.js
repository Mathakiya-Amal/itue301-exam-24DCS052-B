require('dotenv').config();
const mongoose = require('mongoose');
const Hub = require('./models/Hub');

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

async function seedHubs() {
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

    const hubs = await Hub.find().sort({ name: 1 });
    console.log(`Seed complete. Total hubs in DB: ${hubs.length}`);
    hubs.forEach((h) => {
      console.log(`- ${h.name} (${h.city}, ${h.pincode}) | operational=${h.isOperational} | _id=${h._id}`);
    });
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedHubs();
