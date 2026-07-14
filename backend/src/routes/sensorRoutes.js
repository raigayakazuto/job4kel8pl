// routes/sensorRoutes.js
const express = require('express');
const router = express.Router();

/**
 * Struktur Data Telemetri Baru (Bahasa Inggris / Industri Standar):
 * - sensor_id: ID unik (integer)
 * - metric: nama metrik (Suhu -> temperature, Kelembapan -> humidity, Tekanan -> pressure)
 * - reading: nilai aktual (float)
 * - unit: satuan pengukuran (string)
 * - timestamp: waktu update ISO string
 */
let telemetryData = [
    {
        sensor_id: 1,
        metric: 'temperature',
        reading: 25.5,
        unit: '°C',
        timestamp: new Date().toISOString()
    },
    {
        sensor_id: 2,
        metric: 'humidity',
        reading: 75.0,
        unit: '%',
        timestamp: new Date().toISOString()
    },
    {
        sensor_id: 3,
        metric: 'pressure',
        reading: 1013.2,
        unit: 'hPa',
        timestamp: new Date().toISOString()
    }
];

let nextSensorId = 4;

// GET /api/v1/telemetry - Mengambil seluruh metrik telemetri
router.get('/', (req, res) => {
    res.json({
        success: true,
        meta: {
            version: 'v2',
            total_records: telemetryData.length,
            server_time: new Date().toISOString()
        },
        payload: telemetryData
    });
});

// GET /api/v1/telemetry/:metric_name - Mengambil berdasarkan nama metrik (e.g., temperature)
router.get('/:metric_name', (req, res) => {
    const metricName = req.params.metric_name.toLowerCase();
    const foundData = telemetryData.find(t => t.metric.toLowerCase() === metricName);
    
    if (!foundData) {
        return res.status(404).json({
            success: false,
            error: {
                code: 'METRIC_NOT_FOUND',
                message: `Metrik telemetri '${metricName}' tidak ditemukan`
            }
        });
    }
    
    res.json({
        success: true,
        payload: foundData
    });
});

// POST /api/v1/telemetry/register - Menambahkan jenis sensor/metrik baru
router.post('/register', (req, res) => {
    const { metric, reading, unit } = req.body;
    
    if (!metric || reading === undefined || !unit) {
        return res.status(400).json({
            success: false,
            error: {
                code: 'BAD_REQUEST',
                message: 'Payload tidak komplit. Wajib menyertakan metric, reading, dan unit.'
            }
        });
    }
    
    const newMetric = {
        sensor_id: nextSensorId++,
        metric: metric.toLowerCase(),
        reading: parseFloat(reading),
        unit,
        timestamp: new Date().toISOString()
    };
    
    telemetryData.push(newMetric);
    
    res.status(201).json({
        success: true,
        message: 'Metrik telemetri baru berhasil diregistrasi',
        payload: newMetric
    });
});

// POST /api/v1/telemetry/update - Memperbarui nilai metrik secara spesifik (Endpoint Baru tunggal)
router.post('/update', (req, res) => {
    const { metric, reading } = req.body;
    
    if (!metric || reading === undefined) {
        return res.status(400).json({
            success: false,
            error: {
                code: 'INVALID_PAYLOAD',
                message: 'Butuh parameter metrik dan nilai reading'
            }
        });
    }
    
    const target = telemetryData.find(t => t.metric.toLowerCase() === metric.toLowerCase());
    
    if (!target) {
        return res.status(404).json({
            success: false,
            error: {
                code: 'NOT_FOUND',
                message: `Sensor metrik '${metric}' belum terdaftar`
            }
        });
    }
    
    target.reading = parseFloat(reading);
    target.timestamp = new Date().toISOString();
    
    res.json({
        success: true,
        message: 'Nilai telemetri berhasil diperbarui',
        payload: target
    });
});

// POST /api/v1/telemetry/bulk-sync - Update banyak nilai sekaligus dengan struktur baru
router.post('/bulk-sync', (req, res) => {
    const { sync_data } = req.body;
    
    if (!sync_data || !Array.isArray(sync_data)) {
        return res.status(400).json({
            success: false,
            error: { code: 'INVALID_BULK_DATA', message: 'sync_data harus berupa Array' }
        });
    }
    
    let updatedCount = 0;
    sync_data.forEach(item => {
        const { metric, reading } = item;
        const target = telemetryData.find(t => t.metric.toLowerCase() === metric.toLowerCase());
        if (target && reading !== undefined) {
            target.reading = parseFloat(reading);
            target.timestamp = new Date().toISOString();
            updatedCount++;
        }
    });
    
    res.json({
        success: true,
        message: `Sinkronisasi selesai. Berhasil memperbarui ${updatedCount} metrik.`
    });
});

module.exports = router;
