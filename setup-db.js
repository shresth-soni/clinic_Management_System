require('dotenv').config();
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/clinic-db')
  .then(async () => {
    console.log('Connected to MongoDB.');

    // Create collections explicitly so they show up in MongoDB Compass even if empty
    try {
        await mongoose.connection.db.createCollection('users');
        console.log('Created "users" collection.');
    } catch (e) {
        console.log('"users" collection already exists.');
    }

    try {
        await mongoose.connection.db.createCollection('clinics');
        console.log('Created "clinics" collection.');
    } catch (e) {
        console.log('"clinics" collection already exists.');
    }

    try {
        await mongoose.connection.db.createCollection('appointments');
        console.log('Created "appointments" collection.');
    } catch (e) {
        console.log('"appointments" collection already exists.');
    }

    console.log('\n✅ Database "clinic-db" and appropriate collections have been created.');
    console.log('👉 Please click "Refresh" in MongoDB Compass to see them.');
    process.exit(0);
  })
  .catch(err => {
    console.error('Failed to connect to MongoDB:', err);
    process.exit(1);
  });
