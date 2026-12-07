const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.disable('x-powered-by');
// Photos are loaded by the front-end from another port, so allow cross-origin image loading.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.corsOrigins }));
app.use(express.json({ limit: '100kb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), { maxAge: '1d' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Shared / public
app.use('/api/auth', require('./modules/auth/auth.routes'));
app.use('/api/lookups', require('./modules/lookups/lookups.routes'));

// Student portal
app.use('/api/catalog', require('./modules/catalog/catalog.routes'));
app.use('/api/requests', require('./modules/requests/requests.routes'));
app.use('/api/waitlist', require('./modules/waitlist/waitlist.routes'));
app.use('/api/history', require('./modules/history/history.routes'));

// Admin console (every route inside requires an admin token)
app.use('/api/admin', require('./modules/admin/admin.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
