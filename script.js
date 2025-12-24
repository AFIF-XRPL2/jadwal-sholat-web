// ===========================
// KONFIGURASI API
// ===========================
// Menggunakan Aladhan API (gratis, akurat, no CORS issue)
const BASE_URL = "https://api.aladhan.com/v1";

// Method calculation untuk Indonesia
// Method 11 = Kementerian Agama Indonesia (paling akurat untuk Indonesia)
const CALCULATION_METHOD = 11;

// Cache data untuk performa
let locationCache = {};

// Fungsi untuk jam digital
function updateClock() {
  const clockElement = document.getElementById("clock");
  const now = new Date();
  const options = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  };
  clockElement.textContent = now.toLocaleDateString("id-ID", options);
}

setInterval(updateClock, 1000);
updateClock();

// Theme Toggle Functionality
const themeToggle = document.getElementById("theme-toggle");
const body = document.body;
const themeIcon = themeToggle.querySelector("i");

// Load saved theme from localStorage
const savedTheme = localStorage.getItem("theme") || "dark";
body.classList.remove("dark", "light");
body.classList.add(savedTheme);
updateThemeIcon(savedTheme);

// Toggle theme on button click
themeToggle.addEventListener("click", () => {
  const currentTheme = body.classList.contains("dark") ? "dark" : "light";
  const newTheme = currentTheme === "dark" ? "light" : "dark";
  
  body.classList.remove("dark", "light");
  body.classList.add(newTheme);
  localStorage.setItem("theme", newTheme);
  updateThemeIcon(newTheme);
});

// Update icon based on theme
function updateThemeIcon(theme) {
  if (theme === "dark") {
    themeIcon.classList.remove("fa-moon");
    themeIcon.classList.add("fa-sun");
  } else {
    themeIcon.classList.remove("fa-sun");
    themeIcon.classList.add("fa-moon");
  }
}

function showLoading() {
  const prayerTimesElement = document.getElementById("prayer-times");
  const isDark = body.classList.contains("dark");
  
  prayerTimesElement.innerHTML = `
    <div class="flex justify-center items-center my-8">
      <div class="flex flex-row gap-2">
        <div class="w-3 h-3 rounded-full ${isDark ? 'bg-emerald-400' : 'bg-slate-400'} animate-bounce [animation-delay:.7s]"></div>
        <div class="w-3 h-3 rounded-full ${isDark ? 'bg-blue-400' : 'bg-slate-500'} animate-bounce [animation-delay:.3s]"></div>
        <div class="w-3 h-3 rounded-full ${isDark ? 'bg-purple-400' : 'bg-slate-600'} animate-bounce [animation-delay:.7s]"></div>
      </div>
    </div>
  `;
}

function hideLoading() {
  const prayerTimesElement = document.getElementById("prayer-times");
  prayerTimesElement.innerHTML = "";
}

// ===========================
// FUNGSI API ALADHAN
// ===========================

// Fetch jadwal shalat berdasarkan nama kota
async function fetchPrayerTimesByCity(cityName) {
  showLoading();
  
  try {
    // Cek cache
    if (locationCache[cityName.toLowerCase()]) {
      const cachedData = locationCache[cityName.toLowerCase()];
      hideLoading();
      displayPrayerTimes(cachedData.timings, cachedData.city);
      return;
    }
    
    // API dengan method calculation Indonesia
    const url = `${BASE_URL}/timingsByCity?city=${encodeURIComponent(cityName)}&country=Indonesia&method=${CALCULATION_METHOD}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.code !== 200 || !data.data) {
      throw new Error("Invalid response from API");
    }
    
    // Simpan ke cache
    locationCache[cityName.toLowerCase()] = {
      timings: data.data.timings,
      city: data.data.meta.timezone || cityName
    };
    
    hideLoading();
    displayPrayerTimes(data.data.timings, cityName);
    
  } catch (error) {
    hideLoading();
    console.error("Error fetching prayer times:", error);
    
    const isDark = body.classList.contains("dark");
    Swal.fire({
      icon: "error",
      title: "Kota Tidak Ditemukan",
      html: `Tidak dapat menemukan jadwal shalat untuk <b>${cityName}</b>.<br><br>Coba:<br>• Gunakan nama kota besar (Jakarta, Bandung, Surabaya)<br>• Periksa ejaan nama kota`,
      background: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
      color: isDark ? '#e2e8f0' : '#1e293b',
      confirmButtonColor: isDark ? '#10b981' : '#64748b'
    });
  }
}

// Fetch jadwal shalat berdasarkan koordinat (lebih akurat)
async function fetchPrayerTimesByCoordinates(latitude, longitude, cityName) {
  showLoading();
  
  try {
    // API dengan koordinat + method Indonesia
    const url = `${BASE_URL}/timings?latitude=${latitude}&longitude=${longitude}&method=${CALCULATION_METHOD}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.code !== 200 || !data.data) {
      throw new Error("Invalid response from API");
    }
    
    hideLoading();
    displayPrayerTimes(data.data.timings, cityName);
    
  } catch (error) {
    hideLoading();
    console.error("Error fetching prayer times by coordinates:", error);
    
    // Fallback ke city-based
    fetchPrayerTimesByCity(cityName);
  }
}

function displayPrayerTimes(timings, cityName) {
  const prayerTimesElement = document.getElementById("prayer-times");
  prayerTimesElement.innerHTML = "";

  const prayers = [
    { key: "Fajr", name: "Subuh", icon: "fa-sun" },
    { key: "Sunrise", name: "Terbit", icon: "fa-cloud-sun" },
    { key: "Dhuhr", name: "Dzuhur", icon: "fa-clock" },
    { key: "Asr", name: "Ashar", icon: "fa-cloud" },
    { key: "Maghrib", name: "Maghrib", icon: "fa-moon" },
    { key: "Isha", name: "Isya", icon: "fa-star" }
  ];

  prayers.forEach(prayer => {
    const time = timings[prayer.key];
    if (time) {
      const li = document.createElement("li");
      li.className = "prayer-glass flex justify-between items-center px-5 py-4 rounded-xl";
      li.innerHTML = `
        <span class="font-semibold text-primary flex items-center gap-3">
          <i class="fas ${prayer.icon} text-accent text-lg"></i>
          ${prayer.name}
        </span>
        <span class="font-bold text-accent text-lg tracking-wider">${time}</span>
      `;
      prayerTimesElement.appendChild(li);
    }
  });
  
  // Update input dengan nama kota
  document.getElementById("city-input").value = cityName;
}

async function getUserLocation() {
  if (navigator.geolocation) {
    showLoading();

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        
        try {
          // Ambil nama kota dari reverse geocoding
          const locationUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=id`;
          const response = await fetch(locationUrl);
          const locationData = await response.json();
          const cityName = locationData.city || locationData.locality || "Jakarta";
          
          // Update input
          document.getElementById("city-input").value = cityName;
          
          // Fetch prayer times dengan koordinat (lebih akurat)
          await fetchPrayerTimesByCoordinates(latitude, longitude, cityName);
          
        } catch (error) {
          hideLoading();
          console.error("Error fetching location:", error);
          
          const isDark = body.classList.contains("dark");
          Swal.fire({
            icon: "error",
            title: "Error",
            text: "Gagal mendeteksi lokasi. Masukkan kota secara manual.",
            background: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
            color: isDark ? '#e2e8f0' : '#1e293b',
            confirmButtonColor: isDark ? '#10b981' : '#64748b'
          });
        }
      },
      (error) => {
        hideLoading();
        console.error("Geolocation error:", error);
        
        const isDark = body.classList.contains("dark");
        Swal.fire({
          icon: "info",
          title: "Lokasi Tidak Terdeteksi",
          text: "Silakan masukkan nama kota secara manual.",
          background: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          color: isDark ? '#e2e8f0' : '#1e293b',
          confirmButtonColor: isDark ? '#10b981' : '#64748b'
        });
      }
    );
  } else {
    const isDark = body.classList.contains("dark");
    Swal.fire({
      icon: "warning",
      title: "Geolocation Tidak Didukung",
      text: "Browser Anda tidak mendukung geolocation. Masukkan nama kota secara manual.",
      background: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
      color: isDark ? '#e2e8f0' : '#1e293b',
      confirmButtonColor: isDark ? '#10b981' : '#64748b'
    });
  }
}

// ===========================
// EVENT LISTENERS
// ===========================

document.getElementById("search-button").addEventListener("click", () => {
  const city = document.getElementById("city-input").value.trim();
  if (city) {
    fetchPrayerTimesByCity(city);
  } else {
    const isDark = body.classList.contains("dark");
    Swal.fire({
      icon: "warning",
      title: "Perhatian",
      text: "Masukkan nama kota terlebih dahulu.",
      background: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
      color: isDark ? '#e2e8f0' : '#1e293b',
      confirmButtonColor: isDark ? '#10b981' : '#64748b'
    });
  }
});

document.getElementById("city-input").addEventListener("keypress", (event) => {
  if (event.key === "Enter") {
    const city = event.target.value.trim();
    if (city) {
      fetchPrayerTimesByCity(city);
    } else {
      const isDark = body.classList.contains("dark");
      Swal.fire({
        icon: "warning",
        title: "Perhatian",
        text: "Masukkan nama kota terlebih dahulu.",
        background: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
        color: isDark ? '#e2e8f0' : '#1e293b',
        confirmButtonColor: isDark ? '#10b981' : '#64748b'
      });
    }
  }
});

window.onload = () => {
  getUserLocation();
};