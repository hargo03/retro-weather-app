// ===================================
// RETRO WEATHER APP - JAVASCRIPT
// ===================================

// === CONFIGURATION ===
const CONFIG = {
    API_BASE_URL: 'https://api.openweathermap.org/data/2.5',
    STORAGE_KEY_API: 'weatherAppApiKey',
    STORAGE_KEY_UNIT: 'weatherAppUnit',
    STORAGE_KEY_LAST_LOCATION: 'weatherAppLastLocation',
};

// === STATE ===
let state = {
    apiKey: localStorage.getItem(CONFIG.STORAGE_KEY_API) || '',
    unit: localStorage.getItem(CONFIG.STORAGE_KEY_UNIT) || 'metric',
    currentWeather: null,
    forecast: null,
    animationContext: null,
    particles: [],
};

// === DOM ELEMENTS ===
const elements = {
    // Canvas
    canvas: document.getElementById('weatherCanvas'),
    
    // Modals
    setupModal: document.getElementById('setupModal'),
    settingsModal: document.getElementById('settingsModal'),
    
    // Buttons
    refreshBtn: document.getElementById('refreshBtn'),
    settingsBtn: document.getElementById('settingsBtn'),
    searchBtn: document.getElementById('searchBtn'),
    locationBtn: document.getElementById('locationBtn'),
    retryBtn: document.getElementById('retryBtn'),
    saveSetup: document.getElementById('saveSetup'),
    saveSettings: document.getElementById('saveSettings'),
    closeSettings: document.getElementById('closeSettings'),
    unitToggle: document.getElementById('unitToggle'),
    
    // Inputs
    citySearch: document.getElementById('citySearch'),
    setupApiKeyInput: document.getElementById('setupApiKeyInput'),
    apiKeyInput: document.getElementById('apiKeyInput'),
    
    // States
    loadingState: document.getElementById('loadingState'),
    errorState: document.getElementById('errorState'),
    weatherDisplay: document.getElementById('weatherDisplay'),
    errorText: document.getElementById('errorText'),
    
    // Weather Display
    locationName: document.getElementById('locationName'),
    locationTime: document.getElementById('locationTime'),
    weatherIconLarge: document.querySelector('.icon-display'),
    tempValue: document.getElementById('tempValue'),
    weatherDescription: document.getElementById('weatherDescription'),
    feelsLike: document.getElementById('feelsLike'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('windSpeed'),
    pressure: document.getElementById('pressure'),
    visibility: document.getElementById('visibility'),
    sunrise: document.getElementById('sunrise'),
    sunset: document.getElementById('sunset'),
    forecastContainer: document.getElementById('forecastContainer'),
};

// === INITIALIZATION ===
function init() {
    setupCanvas();
    setupEventListeners();
    
    if (!state.apiKey) {
        showSetupModal();
    } else {
        loadLastLocation();
    }
}

// === CANVAS SETUP ===
function setupCanvas() {
    const canvas = elements.canvas;
    const ctx = canvas.getContext('2d');
    
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    state.animationContext = ctx;
    startAnimation();
}

// === EVENT LISTENERS ===
function setupEventListeners() {
    // Search
    elements.searchBtn.addEventListener('click', handleSearch);
    elements.citySearch.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    
    // Location
    elements.locationBtn.addEventListener('click', getUserLocation);
    
    // Refresh
    elements.refreshBtn.addEventListener('click', () => {
        if (state.currentWeather) {
            fetchWeatherByCoords(
                state.currentWeather.coord.lat,
                state.currentWeather.coord.lon
            );
        }
    });
    
    // Settings
    elements.settingsBtn.addEventListener('click', showSettingsModal);
    elements.closeSettings.addEventListener('click', hideSettingsModal);
    elements.saveSettings.addEventListener('click', saveSettings);
    
    // Setup
    elements.saveSetup.addEventListener('click', saveSetup);
    
    // Unit Toggle
    elements.unitToggle.addEventListener('click', toggleUnit);
    
    // Retry
    elements.retryBtn.addEventListener('click', () => {
        hideError();
        loadLastLocation();
    });
    
    // Temperature unit toggles in settings
    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
        });
    });
}

// === MODAL FUNCTIONS ===
function showSetupModal() {
    elements.setupModal.classList.remove('hidden');
}

function hideSetupModal() {
    elements.setupModal.classList.add('hidden');
}

function showSettingsModal() {
    elements.apiKeyInput.value = state.apiKey;
    const activeUnit = state.unit === 'metric' ? 0 : 1;
    document.querySelectorAll('.toggle-btn').forEach((btn, idx) => {
        btn.classList.toggle('active', idx === activeUnit);
    });
    elements.settingsModal.classList.remove('hidden');
}

function hideSettingsModal() {
    elements.settingsModal.classList.add('hidden');
}

function saveSetup() {
    const apiKey = elements.setupApiKeyInput.value.trim();
    if (!apiKey) {
        alert('Please enter a valid API key');
        return;
    }
    
    state.apiKey = apiKey;
    localStorage.setItem(CONFIG.STORAGE_KEY_API, apiKey);
    hideSetupModal();
    getUserLocation();
}

function saveSettings() {
    const apiKey = elements.apiKeyInput.value.trim();
    if (apiKey) {
        state.apiKey = apiKey;
        localStorage.setItem(CONFIG.STORAGE_KEY_API, apiKey);
    }
    
    const activeBtn = document.querySelector('.toggle-btn.active');
    const newUnit = activeBtn.dataset.unit;
    
    if (newUnit !== state.unit) {
        state.unit = newUnit;
        localStorage.setItem(CONFIG.STORAGE_KEY_UNIT, newUnit);
        elements.unitToggle.textContent = newUnit === 'metric' ? 'C' : 'F';
        
        if (state.currentWeather) {
            fetchWeatherByCoords(
                state.currentWeather.coord.lat,
                state.currentWeather.coord.lon
            );
        }
    }
    
    hideSettingsModal();
}

function toggleUnit() {
    state.unit = state.unit === 'metric' ? 'imperial' : 'metric';
    localStorage.setItem(CONFIG.STORAGE_KEY_UNIT, state.unit);
    elements.unitToggle.textContent = state.unit === 'metric' ? 'C' : 'F';
    
    if (state.currentWeather) {
        fetchWeatherByCoords(
            state.currentWeather.coord.lat,
            state.currentWeather.coord.lon
        );
    }
}

// === LOCATION FUNCTIONS ===
function getUserLocation() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser');
        return;
    }
    
    showLoading();
    navigator.geolocation.getCurrentPosition(
        (position) => {
            fetchWeatherByCoords(
                position.coords.latitude,
                position.coords.longitude
            );
        },
        (error) => {
            showError('Unable to get your location. Please search for a city.');
        }
    );
}

function loadLastLocation() {
    const lastLocation = localStorage.getItem(CONFIG.STORAGE_KEY_LAST_LOCATION);
    if (lastLocation) {
        const { lat, lon } = JSON.parse(lastLocation);
        fetchWeatherByCoords(lat, lon);
    } else {
        getUserLocation();
    }
}

function handleSearch() {
    const city = elements.citySearch.value.trim();
    if (!city) return;
    
    fetchWeatherByCity(city);
}

// === API FUNCTIONS ===
async function fetchWeatherByCity(city) {
    showLoading();
    
    try {
        const url = `${CONFIG.API_BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${state.apiKey}&units=${state.unit}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('City not found');
        }
        
        const data = await response.json();
        state.currentWeather = data;
        
        localStorage.setItem(CONFIG.STORAGE_KEY_LAST_LOCATION, JSON.stringify({
            lat: data.coord.lat,
            lon: data.coord.lon
        }));
        
        await fetchForecast(data.coord.lat, data.coord.lon);
        displayWeather();
        hideLoading();
    } catch (error) {
        showError(error.message || 'Failed to fetch weather data');
    }
}

async function fetchWeatherByCoords(lat, lon) {
    showLoading();
    
    try {
        const url = `${CONFIG.API_BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${state.apiKey}&units=${state.unit}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Failed to fetch weather data');
        }
        
        const data = await response.json();
        state.currentWeather = data;
        
        localStorage.setItem(CONFIG.STORAGE_KEY_LAST_LOCATION, JSON.stringify({ lat, lon }));
        
        await fetchForecast(lat, lon);
        displayWeather();
        hideLoading();
    } catch (error) {
        showError(error.message || 'Failed to fetch weather data');
    }
}

async function fetchForecast(lat, lon) {
    try {
        const url = `${CONFIG.API_BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${state.apiKey}&units=${state.unit}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Failed to fetch forecast data');
        }
        
        const data = await response.json();
        state.forecast = data;
    } catch (error) {
        console.error('Forecast error:', error);
    }
}

// === DISPLAY FUNCTIONS ===
function displayWeather() {
    const weather = state.currentWeather;
    
    // Location
    elements.locationName.textContent = `${weather.name}, ${weather.sys.country}`;
    elements.locationTime.textContent = new Date().toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    // Temperature
    elements.tempValue.textContent = Math.round(weather.main.temp);
    elements.feelsLike.textContent = Math.round(weather.main.feels_like);
    elements.weatherDescription.textContent = weather.weather[0].description;
    
    // Weather Icon
    elements.weatherIconLarge.textContent = getWeatherIcon(weather.weather[0].main, weather.weather[0].id);
    
    // Details
    elements.humidity.textContent = `${weather.main.humidity}%`;
    elements.windSpeed.textContent = `${Math.round(weather.wind.speed * (state.unit === 'metric' ? 3.6 : 1))} ${state.unit === 'metric' ? 'km/h' : 'mph'}`;
    elements.pressure.textContent = `${weather.main.pressure} hPa`;
    elements.visibility.textContent = `${(weather.visibility / 1000).toFixed(1)} km`;
    
    // Sun times
    elements.sunrise.textContent = formatTime(weather.sys.sunrise);
    elements.sunset.textContent = formatTime(weather.sys.sunset);
    
    // Forecast
    displayForecast();
    
    // Update animation
    updateWeatherAnimation(weather.weather[0].main, weather.weather[0].id);
    
    elements.weatherDisplay.classList.remove('hidden');
}

function displayForecast() {
    if (!state.forecast) return;
    
    elements.forecastContainer.innerHTML = '';
    
    // Get one forecast per day (around noon)
    const dailyForecasts = [];
    const processedDays = new Set();
    
    state.forecast.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toDateString();
        
        if (!processedDays.has(day) && date.getHours() >= 11 && date.getHours() <= 14) {
            processedDays.add(day);
            dailyForecasts.push(item);
        }
    });
    
    // Take first 5 days
    dailyForecasts.slice(0, 5).forEach(item => {
        const card = document.createElement('div');
        card.className = 'forecast-card';
        
        const date = new Date(item.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        
        card.innerHTML = `
            <div class="forecast-day">${dayName}</div>
            <div class="forecast-icon">${getWeatherIcon(item.weather[0].main, item.weather[0].id)}</div>
            <div class="forecast-temp">${Math.round(item.main.temp)}°</div>
            <div class="forecast-desc">${item.weather[0].description}</div>
        `;
        
        elements.forecastContainer.appendChild(card);
    });
}

// === UTILITY FUNCTIONS ===
function getWeatherIcon(main, id) {
    // Map weather conditions to emoji icons
    const iconMap = {
        'Thunderstorm': '⛈',
        'Drizzle': '🌦',
        'Rain': '🌧',
        'Snow': '❄',
        'Clear': '☀',
        'Clouds': '☁',
        'Mist': '🌫',
        'Smoke': '🌫',
        'Haze': '🌫',
        'Dust': '🌫',
        'Fog': '🌫',
        'Sand': '🌫',
        'Ash': '🌫',
        'Squall': '💨',
        'Tornado': '🌪'
    };
    
    return iconMap[main] || '🌤';
}

function formatTime(timestamp) {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

// === STATE MANAGEMENT ===
function showLoading() {
    elements.loadingState.classList.remove('hidden');
    elements.errorState.classList.add('hidden');
    elements.weatherDisplay.classList.add('hidden');
}

function hideLoading() {
    elements.loadingState.classList.add('hidden');
}

function showError(message) {
    elements.errorText.textContent = message;
    elements.errorState.classList.remove('hidden');
    elements.loadingState.classList.add('hidden');
    elements.weatherDisplay.classList.add('hidden');
}

function hideError() {
    elements.errorState.classList.add('hidden');
}

// ===================================
// WEATHER ANIMATIONS
// ===================================

class Particle {
    constructor(canvas, type) {
        this.canvas = canvas;
        this.type = type;
        this.reset();
    }
    
    reset() {
        this.x = Math.random() * this.canvas.width;
        this.y = Math.random() * this.canvas.height - this.canvas.height;
        this.speed = Math.random() * 3 + 2;
        this.size = Math.random() * 3 + 1;
        this.opacity = Math.random() * 0.5 + 0.3;
        
        if (this.type === 'snow') {
            this.speed = Math.random() * 2 + 1;
            this.size = Math.random() * 4 + 2;
            this.drift = Math.random() * 2 - 1;
        } else if (this.type === 'rain') {
            this.speed = Math.random() * 10 + 5;
            this.size = Math.random() * 2 + 1;
            this.length = Math.random() * 20 + 10;
        }
    }
    
    update() {
        if (this.type === 'snow') {
            this.y += this.speed;
            this.x += this.drift;
        } else if (this.type === 'rain') {
            this.y += this.speed;
        } else {
            this.y += this.speed;
        }
        
        if (this.y > this.canvas.height) {
            this.reset();
        }
        
        if (this.x > this.canvas.width || this.x < 0) {
            this.x = Math.random() * this.canvas.width;
        }
    }
    
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        
        if (this.type === 'snow') {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'rain') {
            ctx.strokeStyle = '#4a90e2';
            ctx.lineWidth = this.size;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(this.x, this.y + this.length);
            ctx.stroke();
        }
        
        ctx.restore();
    }
}

class Cloud {
    constructor(canvas) {
        this.canvas = canvas;
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height * 0.5;
        this.speed = Math.random() * 0.5 + 0.2;
        this.size = Math.random() * 60 + 40;
        this.opacity = Math.random() * 0.3 + 0.1;
    }
    
    update() {
        this.x += this.speed;
        if (this.x > this.canvas.width + this.size) {
            this.x = -this.size;
        }
    }
    
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = '#ffffff';
        
        // Draw cloud shape
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 0.5, 0, Math.PI * 2);
        ctx.arc(this.x + this.size * 0.4, this.y, this.size * 0.4, 0, Math.PI * 2);
        ctx.arc(this.x + this.size * 0.7, this.y, this.size * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
}

let animationFrame;
let weatherType = 'clear';

function updateWeatherAnimation(main, id) {
    weatherType = main.toLowerCase();
    
    // Clear existing particles
    state.particles = [];
    
    const canvas = elements.canvas;
    
    // Create particles based on weather
    if (weatherType === 'rain' || weatherType === 'drizzle') {
        for (let i = 0; i < 150; i++) {
            state.particles.push(new Particle(canvas, 'rain'));
        }
    } else if (weatherType === 'snow') {
        for (let i = 0; i < 100; i++) {
            state.particles.push(new Particle(canvas, 'snow'));
        }
    } else if (weatherType === 'clouds') {
        for (let i = 0; i < 5; i++) {
            state.particles.push(new Cloud(canvas));
        }
    }
}

function animateWeather() {
    const ctx = state.animationContext;
    const canvas = elements.canvas;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw background gradient based on weather
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    
    if (weatherType === 'clear') {
        gradient.addColorStop(0, 'rgba(135, 206, 250, 0.3)');
        gradient.addColorStop(1, 'rgba(255, 223, 186, 0.2)');
    } else if (weatherType === 'rain' || weatherType === 'drizzle' || weatherType === 'thunderstorm') {
        gradient.addColorStop(0, 'rgba(70, 70, 100, 0.4)');
        gradient.addColorStop(1, 'rgba(40, 40, 60, 0.3)');
    } else if (weatherType === 'snow') {
        gradient.addColorStop(0, 'rgba(200, 220, 240, 0.3)');
        gradient.addColorStop(1, 'rgba(240, 248, 255, 0.2)');
    } else if (weatherType === 'clouds') {
        gradient.addColorStop(0, 'rgba(150, 150, 170, 0.3)');
        gradient.addColorStop(1, 'rgba(180, 180, 200, 0.2)');
    } else {
        gradient.addColorStop(0, 'rgba(100, 100, 120, 0.2)');
        gradient.addColorStop(1, 'rgba(80, 80, 100, 0.2)');
    }
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Update and draw particles
    state.particles.forEach(particle => {
        particle.update();
        particle.draw(ctx);
    });
    
    // Add lightning effect for thunderstorms
    if (weatherType === 'thunderstorm' && Math.random() < 0.01) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    
    animationFrame = requestAnimationFrame(animateWeather);
}

function startAnimation() {
    if (animationFrame) {
        cancelAnimationFrame(animationFrame);
    }
    animateWeather();
}

// === START APP ===
document.addEventListener('DOMContentLoaded', init);
