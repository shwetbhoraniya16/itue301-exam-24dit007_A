require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const Parcel = require('../models/Parcel');

const SEED_HUBS = [
  {
    name: 'Mumbai Central Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Bengaluru Tech Park Hub',
    city: 'Bengaluru',
    pincode: '560001',
    isOperational: true,
  },
  {
    name: 'Delhi NCR Hub',
    city: 'New Delhi',
    pincode: '110001',
    isOperational: true,
  },
  {
    name: 'Chennai Maintenance Hub',
    city: 'Chennai',
    pincode: '600001',
    isOperational: false,
  },
];

async function seedDatabase() {
  try {
    await connectDB();

    await Hub.deleteMany({});
    await Customer.deleteMany({});
    await Parcel.deleteMany({});

    const hubs = await Hub.insertMany(SEED_HUBS);
    console.log(`Seeded ${hubs.length} hubs (including 1 non-operational hub).`);

    const customerPassword = await bcrypt.hash('Customer@123', 10);
    const agentPassword = await bcrypt.hash('Agent@123', 10);

    const [customerOne, customerTwo, agent] = await Customer.insertMany([
      {
        name: 'Aarav Sharma',
        email: 'aarav@swiftparcel.local',
        password: customerPassword,
        phone: '9876543210',
        role: 'customer',
      },
      {
        name: 'Priya Nair',
        email: 'priya@swiftparcel.local',
        password: customerPassword,
        phone: '9876543211',
        role: 'customer',
      },
      {
        name: 'Rohan Verma',
        email: 'agent@swiftparcel.local',
        password: agentPassword,
        phone: '9876500001',
        role: 'agent',
      },
    ]);

    const sampleParcels = await Parcel.insertMany([
      {
        trackingId: 'SP1700000001101',
        customerId: customerOne._id,
        originHubId: hubs[0]._id,
        destinationCity: 'Pune',
        weightKg: 2,
        serviceType: 'express',
        charge: 135,
        status: 'booked',
      },
      {
        trackingId: 'SP1700000001102',
        customerId: customerOne._id,
        originHubId: hubs[1]._id,
        destinationCity: 'Hyderabad',
        weightKg: 3.5,
        serviceType: 'standard',
        charge: 120,
        status: 'in-transit',
      },
      {
        trackingId: 'SP1700000001103',
        customerId: customerTwo._id,
        originHubId: hubs[2]._id,
        destinationCity: 'Jaipur',
        weightKg: 1.5,
        serviceType: 'express',
        charge: 120,
        status: 'booked',
      },
    ]);

    console.log(
      `Seeded ${sampleParcels.length} sample parcels and accounts for ${customerOne.email}, ${customerTwo.email}, and ${agent.email}.`
    );
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seedDatabase();
