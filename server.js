
require('dotenv').config();

const dns = require('node:dns');
const express = require('express');
const mongoose = require('mongoose');

const departmentRoutes = require('./routes/departmentRoutes');
const staffRoutes = require('./routes/staffRoutes');
const parentRoutes = require('./routes/parentRoutes');
const studentRoutes = require('./routes/studentRoutes');

const app = express();

app.use(express.json());

// DNS configuration
const dnsServers = (process.env.DNS_SERVERS || '8.8.8.8,8.8.4.4')
  .split(',')
  .map(server => server.trim())
  .filter(Boolean);

if (dnsServers.length > 0) {
  try {
    dns.setServers(dnsServers);
  } catch (error) {
    console.error('Invalid DNS configuration:', error.message);
    process.exit(1);
  }
}

// Home route
app.get('/', (req, res) => {
  res.send('Hello World!');
});

// API routes
app.use('/api/departments', departmentRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/parents', parentRoutes);
app.use('/api/students', studentRoutes);

// MongoDB connection
const mongoUri = process.env.MONGODB_URI?.trim();
const port = process.env.PORT || 3000;

if (!mongoUri) {
  console.error('MONGODB_URI is not set. Add it to .env.');
  process.exit(1);
}

mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 })
  .then(() => {
    console.log('Connected to MongoDB');

    app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  })
  .catch(error => {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  });
