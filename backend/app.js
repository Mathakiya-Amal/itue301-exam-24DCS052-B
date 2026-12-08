const express = require('express');
const cors = require('cors');
const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const hubRoutes = require('./routes/hubRoutes');
const parcelRoutes = require('./routes/parcelRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// 1. Global request logger & core middleware
app.use(requestLogger);
app.use(cors());
app.use(express.json());

// 2. Versioned REST API routers
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);
app.use('/api/v1/admin', adminRoutes);

// 3. 404 and global error handlers (registered last)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
