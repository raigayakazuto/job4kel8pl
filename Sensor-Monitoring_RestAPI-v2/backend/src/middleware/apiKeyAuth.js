// middleware/apiKeyAuth.js

/**
 * Middleware untuk memvalidasi API Key (X-Telemetry-Token)
 * Menggunakan nama header baru untuk menyesuaikan arsitektur API baru.
 */
const apiKeyAuth = (req, res, next) => {
    // Menggunakan header custom baru: x-telemetry-token
    const clientToken = req.headers['x-telemetry-token'] || req.headers['x-api-key'];
    const serverToken = process.env.API_KEY || 'sensor_monitoring_2024_secure_key';
    
    if (!clientToken) {
        return res.status(401).json({
            success: false,
            error: {
                code: 'UNAUTHORIZED',
                message: 'Token otentikasi tidak ditemukan. Kirim token di header x-telemetry-token'
            }
        });
    }
    
    if (clientToken !== serverToken) {
        return res.status(403).json({
            success: false,
            error: {
                code: 'FORBIDDEN',
                message: 'Token otentikasi tidak valid. Akses ditolak.'
            }
        });
    }
    
    next();
};

module.exports = apiKeyAuth;
