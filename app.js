// Initialize Lucide Icons
lucide.createIcons();

// State Management
const state = {
    location: null,
    weather: null,
    zones: [],
    safetyStatus: 'checking'
};

// UI Elements
const ui = {
    safetyStatus: document.getElementById('safety-status'),
    safetyMessage: document.getElementById('safety-message'),
    indicatorRing: document.getElementById('indicator-ring'),
    windValue: document.getElementById('wind-value'),
    visibilityValue: document.getElementById('visibility-value'),
    rainValue: document.getElementById('rain-value'),
    zonesValue: document.getElementById('zones-value'),
    loader: document.getElementById('loader'),
    statusBadge: document.getElementById('status-badge')
};

// Map Initialization
let map;
function initMap(lat, lon) {
    map = L.map('map', {
        zoomControl: false,
        attributionControl: false
    }).setView([lat, lon], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

    L.marker([lat, lon]).addTo(map)
        .bindPopup('Your Location')
        .openPopup();

    // Adding PDOK WMS layer for No-Fly Zones (NL specific)
    const noFlyLayer = L.tileLayer.wms('https://service.pdok.nl/mw/no-fly-zones-drones/wms/v1_0', {
        layers: 'no-fly-zones',
        format: 'image/png',
        transparent: true,
        opacity: 0.6
    }).addTo(map);
}

// Fetch Weather Data (Open-Meteo)
async function fetchWeather(lat, lon) {
    try {
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=wind_speed_10m,visibility,precipitation&wind_speed_unit=kmh`);
        const data = await response.json();
        return data.current;
    } catch (error) {
        console.error('Weather fetch error:', error);
        return null;
    }
}

// Check Safety Conditions
function updateSafety() {
    const { wind_speed_10m: wind, visibility, precipitation: rain } = state.weather;

    let score = 0; // 0 = Safe, 1 = Caution, 2 = Danger
    let message = "Perfect flying conditions!";

    // Wind logic
    if (wind > 30) { score = 2; message = "Wind too strong!"; }
    else if (wind > 20) { score = Math.max(score, 1); message = "Breezy, fly with caution."; }

    // Visibility logic (Open-Meteo visibility is in meters)
    if (visibility < 1000) { score = 2; message = "Visibility too low!"; }
    else if (visibility < 3000) { score = Math.max(score, 1); message = "Low visibility."; }

    // Rain logic
    if (rain > 0.5) { score = 2; message = "It is raining!"; }
    else if (rain > 0) { score = Math.max(score, 1); message = "Light rain detected."; }

    // Update UI
    ui.windValue.innerText = `${wind} km/h`;
    ui.visibilityValue.innerText = `${(visibility / 1000).toFixed(1)} km`;
    ui.rainValue.innerText = `${rain} mm`;

    ui.indicatorRing.classList.remove('state-safe', 'state-caution', 'state-danger');

    if (score === 0) {
        ui.safetyStatus.innerText = "SAFE";
        ui.indicatorRing.classList.add('state-safe');
        ui.statusBadge.innerText = "Vlucht OK";
        ui.statusBadge.style.color = "var(--accent-safe)";
    } else if (score === 1) {
        ui.safetyStatus.innerText = "CAUTION";
        ui.indicatorRing.classList.add('state-caution');
        ui.statusBadge.innerText = "Pas Op";
        ui.statusBadge.style.color = "var(--accent-caution)";
    } else {
        ui.safetyStatus.innerText = "DANGER";
        ui.indicatorRing.classList.add('state-danger');
        ui.statusBadge.innerText = "Niet Vliegen";
        ui.statusBadge.style.color = "var(--accent-danger)";
    }

    ui.safetyMessage.innerText = message;
}

// Start Application
async function start() {
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude: lat, longitude: lon } = position.coords;
            state.location = { lat, lon };

            initMap(lat, lon);

            const weather = await fetchWeather(lat, lon);
            if (weather) {
                state.weather = weather;
                updateSafety();
            }

            // Zones summary (mocked for now as WMS is visual)
            ui.zonesValue.innerText = "Check Map";

            // Hide loader
            setTimeout(() => {
                ui.loader.style.opacity = '0';
                setTimeout(() => ui.loader.style.display = 'none', 500);
            }, 1000);

        }, (error) => {
            alert("Location access denied. Using default (Amsterdam).");
            startWithDefaults();
        });
    } else {
        startWithDefaults();
    }
}

function startWithDefaults() {
    // Amsterdam defaults
    const lat = 52.3676;
    const lon = 4.9041;
    initMap(lat, lon);
    // ... rest of logic
    ui.loader.style.display = 'none';
}

start();
