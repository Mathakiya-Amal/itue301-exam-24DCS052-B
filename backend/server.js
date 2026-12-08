require('dotenv').config();
require('./listeners/notificationListener');
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`SwiftParcel backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start SwiftParcel server:', err.message);
    process.exit(1);
  }
}

startServer();
