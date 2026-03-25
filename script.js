/**
 * ============================================================
 *  Aapka Apna Weather — script.js
 *  Vanilla JS | OpenWeatherMap API
 * ============================================================
 *
 * NOTE FOR USERS:
 *  Replace the API_KEY below with your own free key from:
 *  https://openweathermap.org/api  (takes ~10 min to activate)
 * ============================================================
 */

/* ============================================================
   CONFIG
   ============================================================ */
const API_KEY    = '18ac81a2c6ef155634ad8f70cec84399'; 
const BASE_URL   = 'https://api.openweathermap.org/data/2.5';
const AQI_URL    = 'https://api.openweathermap.org/data/2.5/air_pollution';
const DEFAULT_CITY = 'New Delhi'; // Default city on load
const MAX_HISTORY  = 7;           // Max recent searches stored

/* ============================================================
   DOM REFERENCES
   ============================================================ */
const searchInput     = document.getElementById('searchInput');
const searchBtn       = document.getElementById('searchBtn');
const loaderOverlay   = document.getElementById('loaderOverlay');
const errorCard       = document.getElementById('errorCard');
const errorMessage    = document.getElementById('errorMessage');
const weatherDisplay  = document.getElementById('weatherDisplay');
const historySection  = document.getElementById('historySection');
const historyChips    = document.getElementById('historyChips');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const timeDisplay     = document.getElementById('timeDisplay');

// Weather data elements
const cityName       = document.getElementById('cityName');
const cityCountry    = document.getElementById('cityCountry');
const weatherDesc    = document.getElementById('weatherDesc');
const dateInfo       = document.getElementById('dateInfo');
const weatherIcon    = document.getElementById('weatherIcon');
const tempValue      = document.getElementById('tempValue');
const feelsLike      = document.getElementById('feelsLike');
const feelsLikeHero  = document.getElementById('feelsLikeHero');
const humidity       = document.getElementById('humidity');
const humidityBar    = document.getElementById('humidityBar');
const windSpeed      = document.getElementById('windSpeed');
const windDir        = document.getElementById('windDir');
const aqiValue       = document.getElementById('aqiValue');
const aqiBadge       = document.getElementById('aqiBadge');
const aqiNeedle      = document.getElementById('aqiNeedle');
const pressure       = document.getElementById('pressure');
const visibility     = document.getElementById('visibility');
const sunrise        = document.getElementById('sunrise');
const sunset         = document.getElementById('sunset');
const feelsTag       = document.getElementById('feelsTag');
const sunPosition    = document.getElementById('sunPosition');

/* ============================================================
   UTILITIES
   ============================================================ */

/**
 * Convert Unix timestamp to "HH:MM AM/PM" format
 * @param {number} unix  - Unix timestamp in seconds
 * @param {number} offset - Timezone offset in seconds
 */
function formatTime(unix, offset = 0) {
  const d = new Date((unix + offset) * 1000);
  let h = d.getUTCHours(), m = d.getUTCMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m.toString().padStart(2, '0')} ${ampm}`;
}

/**
 * Get current date formatted as "Wednesday, 25 March 2026"
 */
function getFormattedDate() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
}

/**
 * Convert degrees to compass direction
 */
function degreesToDir(deg) {
  const dirs = ['N','NE','E','SE','S','SW','W','NW'];
  return dirs[Math.round(deg / 45) % 8];
}

/**
 * Map AQI index (1-5) to label & CSS class
 */
function getAQIInfo(index) {
  const map = {
    1: { label: 'Good',          cls: 'good'         },
    2: { label: 'Fair',          cls: 'moderate'      },
    3: { label: 'Moderate',      cls: 'unhealthy'     },
    4: { label: 'Poor',          cls: 'very-unhealthy'},
    5: { label: 'Very Poor',     cls: 'hazardous'     },
  };
  return map[index] || { label: 'Unknown', cls: 'moderate' };
}

/**
 * Get feels-like comfort tag
 */
function getFeelsTag(actual, feels) {
  const diff = feels - actual;
  if (diff > 3)  return 'Warmer than it looks';
  if (diff < -3) return 'Cooler than it looks';
  return 'Accurate to actual';
}

/* ============================================================
   LIVE CLOCK
   ============================================================ */
function updateClock() {
  const now = new Date();
  const h = now.getHours().toString().padStart(2,'0');
  const m = now.getMinutes().toString().padStart(2,'0');
  const s = now.getSeconds().toString().padStart(2,'0');
  timeDisplay.textContent = `${h}:${m}:${s}`;
}
setInterval(updateClock, 1000);
updateClock();

/* ============================================================
   BACKGROUND PARTICLES
   ============================================================ */
function generateParticles() {
  const container = document.getElementById('bgParticles');
  const count = 30;
  for (let i = 0; i < count; i++) {
    const span = document.createElement('span');
    span.style.left     = `${Math.random() * 100}%`;
    span.style.width    = `${1 + Math.random() * 2}px`;
    span.style.height   = span.style.width;
    span.style.opacity  = Math.random() * 0.5;
    span.style.animationDuration  = `${8 + Math.random() * 18}s`;
    span.style.animationDelay     = `-${Math.random() * 20}s`;
    container.appendChild(span);
  }
}
generateParticles();

/* ============================================================
   SEARCH HISTORY (localStorage)
   ============================================================ */
function getHistory() {
  return JSON.parse(localStorage.getItem('aaW_history') || '[]');
}

function saveHistory(city) {
  let hist = getHistory().filter(c => c.toLowerCase() !== city.toLowerCase());
  hist.unshift(city);
  if (hist.length > MAX_HISTORY) hist = hist.slice(0, MAX_HISTORY);
  localStorage.setItem('aaW_history', JSON.stringify(hist));
}

function clearHistory() {
  localStorage.removeItem('aaW_history');
  renderHistory();
}

function renderHistory() {
  const hist = getHistory();
  historyChips.innerHTML = '';

  if (hist.length === 0) {
    historySection.classList.remove('visible');
    return;
  }

  historySection.classList.add('visible');
  hist.forEach(city => {
    const chip = document.createElement('button');
    chip.className = 'history-chip';
    chip.innerHTML = `
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" width="12" height="12">
        <circle cx="8" cy="8" r="6.5"/><polyline points="8 5 8 8 10 10"/>
      </svg>
      ${city}
    `;
    chip.addEventListener('click', () => fetchWeather(city));
    historyChips.appendChild(chip);
  });
}

/* ============================================================
   UI STATE HELPERS
   ============================================================ */
function showLoader() {
  loaderOverlay.classList.add('active');
  errorCard.classList.remove('active');
  weatherDisplay.classList.remove('visible');
}

function hideLoader() {
  loaderOverlay.classList.remove('active');
}

function showError(msg = 'City not found. Please try again.') {
  hideLoader();
  errorCard.classList.add('active');
  errorMessage.textContent = msg;
}

function hideError() {
  errorCard.classList.remove('active');
}

function showWeather() {
  weatherDisplay.classList.add('visible');
}

/* ============================================================
   ANIMATE STAT BAR
   ============================================================ */
function animateBar(el, pct) {
  // Small timeout so CSS transition triggers after paint
  setTimeout(() => { el.style.width = `${Math.min(pct, 100)}%`; }, 80);
}

/* ============================================================
   POPULATE WEATHER UI
   ============================================================ */
function populateWeather(data, aqiData) {
  const { name, sys, weather, main, wind, visibility: vis, timezone } = data;

  /* --- Hero --- */
  cityName.textContent     = name;
  cityCountry.textContent  = sys.country;
  weatherDesc.textContent  = weather[0].description;
  dateInfo.textContent     = getFormattedDate();
  tempValue.textContent    = Math.round(main.temp);
  feelsLikeHero.textContent = Math.round(main.feels_like);

  /* --- Icon --- */
  const iconCode = weather[0].icon;
  weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  weatherIcon.alt = weather[0].description;

  /* --- Stats --- */
  // Humidity
  humidity.textContent  = `${main.humidity}%`;
  animateBar(humidityBar, main.humidity);

  // Wind
  windSpeed.textContent = `${(wind.speed * 3.6).toFixed(1)} km/h`;
  windDir.textContent   = `↗ ${degreesToDir(wind.deg || 0)}`;

  // Feels Like
  feelsLike.textContent = `${Math.round(main.feels_like)}°C`;
  feelsTag.textContent  = getFeelsTag(main.temp, main.feels_like);

  // Pressure
  pressure.textContent  = main.pressure;

  // Visibility
  visibility.textContent = vis ? (vis / 1000).toFixed(1) : '—';

  /* --- AQI --- */
  if (aqiData && aqiData.list && aqiData.list[0]) {
    const aqi = aqiData.list[0].main.aqi;
    const info = getAQIInfo(aqi);
    aqiValue.textContent = aqi;
    aqiBadge.textContent = info.label;
    aqiBadge.className   = `aqi-badge ${info.cls}`;
    // Move needle: AQI 1-5 → 10%-90%
    const pct = ((aqi - 1) / 4) * 80 + 10;
    setTimeout(() => { aqiNeedle.style.left = `${pct}%`; }, 100);
  } else {
    aqiValue.textContent = 'N/A';
    aqiBadge.textContent = 'Unavailable';
    aqiBadge.className   = 'aqi-badge moderate';
  }

  /* --- Sun Times --- */
  sunrise.textContent = formatTime(sys.sunrise, timezone);
  sunset.textContent  = formatTime(sys.sunset, timezone);

  // Animate sun position on arc based on current time
  const now        = Math.floor(Date.now() / 1000) + timezone;
  const dayLen     = sys.sunset - sys.sunrise;
  const elapsed    = (now % 86400) - (sys.sunrise % 86400);
  const progress   = Math.max(0, Math.min(1, elapsed / dayLen));
  // Arc from (10,55) to (110,55) via (60,5)
  const t   = progress;
  const cx  = (1-t)*(1-t)*10 + 2*(1-t)*t*60 + t*t*110;
  const cy  = (1-t)*(1-t)*55 + 2*(1-t)*t*5  + t*t*55;
  sunPosition.setAttribute('cx', cx.toFixed(1));
  sunPosition.setAttribute('cy', cy.toFixed(1));
}

/* ============================================================
   API FETCH
   ============================================================ */
async function fetchWeather(city) {
  if (!city.trim()) return;

  // Demo mode: No real API key set
  if (API_KEY === 'YOUR_OPENWEATHERMAP_API_KEY') {
    useDemoData(city);
    return;
  }

  showLoader();
  hideError();
  searchInput.value = city;

  try {
    /* 1. Fetch current weather */
    const weatherRes = await fetch(
      `${BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`
    );

    if (!weatherRes.ok) {
      if (weatherRes.status === 404) throw new Error('City not found. Try a different name.');
      if (weatherRes.status === 401) throw new Error('Invalid API key. Check your OpenWeatherMap key.');
      throw new Error('Failed to fetch weather. Please try again.');
    }

    const weatherData = await weatherRes.json();

    /* 2. Fetch AQI using coordinates from weather response */
    const { lat, lon } = weatherData.coord;
    const aqiRes  = await fetch(
      `${AQI_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}`
    );
    const aqiData = aqiRes.ok ? await aqiRes.json() : null;

    /* 3. Populate UI */
    hideLoader();
    hideError();
    populateWeather(weatherData, aqiData);
    showWeather();

    /* 4. Save to history */
    saveHistory(weatherData.name);
    renderHistory();

  } catch (err) {
    showError(err.message || 'Something went wrong. Please try again.');
  }
}

/* ============================================================
   DEMO DATA (runs when no real API key is provided)
   ============================================================ */
function useDemoData(city = 'New Delhi') {
  showLoader();

  // Simulate network delay
  setTimeout(() => {
    const now = Math.floor(Date.now() / 1000);

    const fakeWeather = {
      name: city || 'New Delhi',
      sys:  { country: 'IN', sunrise: now - 21600, sunset: now + 21600 },
      weather: [{ description: 'scattered clouds', icon: '03d' }],
      main: {
        temp: 32, feels_like: 38, humidity: 58,
        pressure: 1008, temp_min: 29, temp_max: 35
      },
      wind: { speed: 4.5, deg: 220 },
      visibility: 8000,
      timezone: 19800,
      coord: { lat: 28.6, lon: 77.2 }
    };

    const fakeAqi = { list: [{ main: { aqi: 3 } }] };

    hideLoader();
    hideError();
    populateWeather(fakeWeather, fakeAqi);
    showWeather();
    saveHistory(fakeWeather.name);
    renderHistory();
  }, 1200);
}

/* ============================================================
   EVENT LISTENERS
   ============================================================ */

// Search button click
searchBtn.addEventListener('click', () => {
  const city = searchInput.value.trim();
  if (city) fetchWeather(city);
});

// Enter key in input
searchInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const city = searchInput.value.trim();
    if (city) fetchWeather(city);
  }
});

// Clear history
clearHistoryBtn.addEventListener('click', () => {
  // Fade out chips before removing
  historyChips.style.opacity = '0';
  historyChips.style.transform = 'translateY(-8px)';
  historyChips.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
  setTimeout(() => {
    clearHistory();
    historyChips.style.opacity = '';
    historyChips.style.transform = '';
  }, 300);
});

/* ============================================================
   INIT
   ============================================================ */
(function init() {
  // Render stored history chips
  renderHistory();

  // Load default city
  fetchWeather(DEFAULT_CITY);
})();
