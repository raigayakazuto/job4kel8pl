/**
 * ============================================
 * ENGINE INTEGRATION DASHBOARD TELEMETRI (v2)
 * ============================================
 */

const CONFIG = {
    // Menyesuaikan base path REST API arsitektur baru v1
    API_BASE_URL: 'http://localhost:3000',
    API_PATH: '/api/v1/telemetry',
    
    // Header otentikasi baru
    API_TOKEN: 'sensor_monitoring_2024_secure_key',
    POLLING_INTERVAL: 3000,
    FETCH_TIMEOUT: 5000
};

let previousData = {
    temperature: null,
    humidity: null,
    pressure: null
};

let isServerOnline = false;
let pollingInterval = null;
let isFetching = false;

const DOM = {
    serverStatus: document.getElementById('serverStatus'),
    statusDot: document.querySelector('.status-dot'),
    statusText: document.querySelector('.status-text'),
    lastUpdateTime: document.querySelector('#lastUpdate span'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    alertCount: document.getElementById('alertCount'),
    
    // Suhu
    valueSuhu: document.getElementById('valueSuhu'),
    timeSuhu: document.getElementById('timeSuhu'),
    badgeSuhu: document.querySelector('[data-sensor="suhu"] .badge'),
    progressSuhu: document.querySelector('[data-sensor="suhu"] .progress-fill'),
    cardSuhu: document.querySelector('[data-sensor="suhu"]'),
    
    // Kelembapan
    valueKelembapan: document.getElementById('valueKelembapan'),
    timeKelembapan: document.getElementById('timeKelembapan'),
    badgeKelembapan: document.querySelector('[data-sensor="kelembapan"] .badge'),
    progressKelembapan: document.querySelector('[data-sensor="kelembapan"] .progress-fill'),
    cardKelembapan: document.querySelector('[data-sensor="kelembapan"]'),
    
    // Tekanan
    valueTekanan: document.getElementById('valueTekanan'),
    timeTekanan: document.getElementById('timeTekanan'),
    badgeTekanan: document.querySelector('[data-sensor="tekanan"] .badge'),
    progressTekanan: document.querySelector('[data-sensor="tekanan"] .progress-fill'),
    cardTekanan: document.querySelector('[data-sensor="tekanan"]')
};

function formatTime(isoString) {
    if (!isoString) return '--';
    const date = new Date(isoString);
    return date.toLocaleTimeString('id-ID') + ' ' + date.toLocaleDateString('id-ID');
}

function getSensorStatus(metric, value) {
    if (metric === 'temperature') {
        if (value > 35) return { status: 'danger', text: 'Overheat' };
        if (value > 30) return { status: 'warning', text: 'Warning' };
        return { status: 'normal', text: 'Optimal' };
    } else if (metric === 'humidity') {
        if (value > 90 || value < 30) return { status: 'danger', text: 'Kritis' };
        if (value > 80 || value < 40) return { status: 'warning', text: 'Waspada' };
        return { status: 'normal', text: 'Stabil' };
    } else if (metric === 'pressure') {
        if (value > 1050 || value < 980) return { status: 'danger', text: 'Ekstrim' };
        return { status: 'normal', text: 'Normal' };
    }
    return { status: 'normal', text: 'OK' };
}

function calculateProgress(metric, value) {
    if (metric === 'temperature') return Math.min(100, Math.max(0, ((value - 20) / 15) * 100));
    if (metric === 'humidity') return Math.min(100, Math.max(0, ((value - 30) / 60) * 100));
    if (metric === 'pressure') return Math.min(100, Math.max(0, ((value - 980) / 70) * 100));
    return 50;
}

async function fetchWithTimeout(url, options, timeout = CONFIG.FETCH_TIMEOUT) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
        const response = await fetch(url, { ...options, signal: controller.signal });
        clearTimeout(id);
        return response;
    } catch (err) {
        clearTimeout(id);
        throw err;
    }
}

async function updateDashboardData() {
    if (isFetching) return;
    isFetching = true;
    
    try {
        const response = await fetchWithTimeout(`${CONFIG.API_BASE_URL}${CONFIG.API_PATH}`, {
            method: 'GET',
            headers: {
                // Mendukung token otentikasi kustom arsitektur baru
                'x-telemetry-token': CONFIG.API_TOKEN,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) throw new Error('Server returned error status');
        
        const jsonResult = await response.json();
        
        // Memetakan struktur response baru (jsonResult.payload)
        if (jsonResult.success && Array.isArray(jsonResult.payload)) {
            updateServerStatus(true);
            let alerts = 0;
            
            jsonResult.payload.forEach(item => {
                const metricName = item.metric; // nama kunci baru
                const value = item.reading;    // nama kunci baru
                const timestamp = item.timestamp; // nama kunci baru
                
                let valEl, timeEl, badgeEl, progressEl, cardEl;
                let prevKey;
                
                if (metricName === 'temperature') {
                    valEl = DOM.valueSuhu; timeEl = DOM.timeSuhu; badgeEl = DOM.badgeSuhu; progressEl = DOM.progressSuhu; cardEl = DOM.cardSuhu;
                    prevKey = 'temperature';
                } else if (metricName === 'humidity') {
                    valEl = DOM.valueKelembapan; timeEl = DOM.timeKelembapan; badgeEl = DOM.badgeKelembapan; progressEl = DOM.progressKelembapan; cardEl = DOM.cardKelembapan;
                    prevKey = 'humidity';
                } else if (metricName === 'pressure') {
                    valEl = DOM.valueTekanan; timeEl = DOM.timeTekanan; badgeEl = DOM.badgeTekanan; progressEl = DOM.progressTekanan; cardEl = DOM.cardTekanan;
                    prevKey = 'pressure';
                }
                
                if (valEl) {
                    valEl.textContent = value.toFixed(1);
                    timeEl.textContent = formatTime(timestamp);
                    
                    const state = getSensorStatus(metricName, value);
                    if (state.status === 'danger' || state.status === 'warning') alerts++;
                    
                    badgeEl.textContent = state.text;
                    badgeEl.className = `badge ${state.status}`;
                    
                    const pct = calculateProgress(metricName, value);
                    progressEl.style.width = `${pct}%`;
                    
                    if (previousData[prevKey] !== null && previousData[prevKey] !== value) {
                        valEl.classList.add('value-updated');
                        setTimeout(() => valEl.classList.remove('value-updated'), 600);
                    }
                    
                    previousData[prevKey] = value;
                }
            });
            
            DOM.alertCount.textContent = alerts + " Triggered";
            DOM.lastUpdateTime.textContent = new Date().toLocaleTimeString('id-ID');
        }
    } catch (error) {
        console.error('Fetch error:', error);
        updateServerStatus(false);
    } finally {
        isFetching = false;
    }
}

function updateServerStatus(isOnline) {
    isServerOnline = isOnline;
    if (isOnline) {
        DOM.statusDot.className = 'status-dot online';
        DOM.statusText.textContent = 'Engine Active';
    } else {
        DOM.statusDot.className = 'status-dot offline';
        DOM.statusText.textContent = 'Engine Disconnected';
        
        DOM.valueSuhu.textContent = '--';
        DOM.valueKelembapan.textContent = '--';
        DOM.valueTekanan.textContent = '--';
    }
}

function startPolling() {
    updateDashboardData();
    pollingInterval = setInterval(updateDashboardData, CONFIG.POLLING_INTERVAL);
}

function stopPolling() {
    if (pollingInterval) clearInterval(pollingInterval);
}

function hideLoading() {
    setTimeout(() => {
        DOM.loadingOverlay.style.opacity = '0';
        setTimeout(() => DOM.loadingOverlay.style.display = 'none', 400);
    }, 800);
}

window.addEventListener('unhandledrejection', (event) => {
    updateServerStatus(false);
});

function initDashboard() {
    startPolling();
    hideLoading();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDashboard);
} else {
    initDashboard();
}

window.addEventListener('beforeunload', stopPolling);
