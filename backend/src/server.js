// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const apiKeyAuth = require('./middleware/apiKeyAuth');
const telemetryRoutes = require('./routes/sensorRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root endpoint untuk informasi API v2 terbaru
app.get('/', (req, res) => {
    res.json({
        success: true,
        api_name: 'Smart Telemetry Edge REST API',
        version: '2.0.0 (v1/telemetry Architecture)',
        endpoints: {
            fetchAllTelemetry: 'GET /api/v1/telemetry',
            fetchMetricDetails: 'GET /api/v1/telemetry/:metric_name',
            registerNewMetric: 'POST /api/v1/telemetry/register',
            updateSingleMetric: 'POST /api/v1/telemetry/update',
            bulkSyncMetrics: 'POST /api/v1/telemetry/bulk-sync'
        },
        security: {
            auth_required: 'Ya, pada semua prefix /api/v1/',
            expected_header: 'x-telemetry-token'
        }
    });
});

//Terapkan token auth pada router telemetri v1 baru
app.use('/api/v1/telemetry', apiKeyAuth, telemetryRoutes);

// 404 Handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: `Endpoint ${req.method} ${req.url} tidak valid` }
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Core Engine Exception:', err.stack);
    res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_SERVER_ERROR', message: 'Terjadi gangguan internal pada server Engine' }
    });
});

app.listen(PORT, () => {
    print = console.log;
    print('==================================================');
    print('🌌 CORE TELEMETRY API ENGINE v2 IS ACTIVE');
    print(`📡 Server Node berjalan pada: http://localhost:${PORT}`);
    print('==================================================');
    print('📌 Base Path Baru: http://localhost:' + PORT + '/api/v1/telemetry');
});
