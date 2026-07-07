/**
 * Interactive Food Ordering Behavior Dashboard - JavaScript Engine
 * Dynamic CSV loading, responsive client-side filtering, statistical aggregates,
 * multi-tab Tableau-style dashboard rendering, pagination, and theme toggle controls.
 */

// Application State
let appState = {
  rawDataset: [],
  filteredDataset: [],
  activeTab: 'overview', // Current active view
  filters: {
    city: 'All',
    cuisines: ['Biryani', 'Chinese', 'Desserts', 'Fast Food', 'North Indian', 'South Indian'],
    dayType: 'All',
    weather: 'All',
    discount: 'All',
    maxAge: 60,
    searchQuery: ''
  },
  pagination: {
    currentPage: 1,
    pageSize: 10
  },
  theme: 'dark',
  charts: {} // Tracks instantiated charts
};

// Constant Chart Colors for Themes
const chartColors = {
  dark: {
    text: '#9ca3af',
    border: 'rgba(255, 255, 255, 0.08)',
    palette: ['#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#ef4444'],
    tooltipTheme: 'dark'
  },
  light: {
    text: '#475569',
    border: 'rgba(0, 0, 0, 0.08)',
    palette: ['#2563eb', '#7c3aed', '#db2777', '#059669', '#d97706', '#dc2626'],
    tooltipTheme: 'light'
  }
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  setupTheme();
  initEventListeners();
  loadDataset();
  
  // Handlers for manual CSV fallback selection
  const fileInput = document.getElementById('csv-file-input');
  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = function(event) {
        const fallbackEl = document.getElementById('fallback-upload');
        if (fallbackEl) fallbackEl.style.display = 'none';
        parseAndInitialize(event.target.result);
      };
      reader.readAsText(file);
    });
  }
});

// Theme Setup and Toggle
function setupTheme() {
  const savedTheme = localStorage.getItem('dashboard-theme');
  if (savedTheme === 'light') {
    appState.theme = 'light';
    document.body.classList.add('light-theme');
  } else {
    appState.theme = 'dark';
    document.body.classList.remove('light-theme');
  }
  
  // Setup button listener
  document.getElementById('theme-toggle-btn').addEventListener('click', () => {
    if (appState.theme === 'dark') {
      appState.theme = 'light';
      document.body.classList.add('light-theme');
      localStorage.setItem('dashboard-theme', 'light');
    } else {
      appState.theme = 'dark';
      document.body.classList.remove('light-theme');
      localStorage.setItem('dashboard-theme', 'dark');
    }
    updateChartThemes();
  });
}

// Setup Event Listeners for Filters and Tab Controls
function initEventListeners() {
  // City Filter
  document.getElementById('filter-city').addEventListener('change', (e) => {
    appState.filters.city = e.target.value;
    onFilterChange();
  });

  // Cuisine Filter (Checkboxes)
  const cuisineCheckboxes = document.querySelectorAll('#cuisine-group input[type="checkbox"]');
  cuisineCheckboxes.forEach(cb => {
    cb.addEventListener('change', () => {
      appState.filters.cuisines = Array.from(cuisineCheckboxes)
        .filter(c => c.checked)
        .map(c => c.value);
      onFilterChange();
    });
  });

  // Day Type Radio Group
  document.querySelectorAll('input[name="day_type"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      appState.filters.dayType = e.target.value;
      onFilterChange();
    });
  });

  // Weather Radio Group
  document.querySelectorAll('input[name="rainy_weather"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      appState.filters.weather = e.target.value;
      onFilterChange();
    });
  });

  // Discount Filter
  document.getElementById('filter-discount').addEventListener('change', (e) => {
    appState.filters.discount = e.target.value;
    onFilterChange();
  });

  // Age Range Slider
  const ageSlider = document.getElementById('filter-age-max');
  const ageLabel = document.getElementById('age-max-value');
  ageSlider.addEventListener('input', (e) => {
    ageLabel.textContent = e.target.value;
    appState.filters.maxAge = parseInt(e.target.value);
    onFilterChange();
  });

  // Table Search Input (Explorer tab)
  document.getElementById('search-input').addEventListener('input', (e) => {
    appState.filters.searchQuery = e.target.value.trim().toLowerCase();
    appState.pagination.currentPage = 1; // reset page on search
    applyFilters();
  });

  // Reset Filters Button
  document.getElementById('btn-reset-filters').addEventListener('click', () => {
    resetFilters();
  });

  // Tab Switcher Buttons Interaction
  const tabButtons = document.querySelectorAll('.tab-btn');
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      switchTab(tabId);
    });
  });
}

// Tab Switching Controller
function switchTab(tabId) {
  if (appState.activeTab === tabId) return;
  appState.activeTab = tabId;

  // Update tabs buttons UI active classes
  document.querySelectorAll('.tab-btn').forEach(btn => {
    if (btn.getAttribute('data-tab') === tabId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Update tab content blocks visibility
  document.querySelectorAll('.tab-content').forEach(content => {
    if (content.id === `view-${tabId}`) {
      content.classList.add('active');
    } else {
      content.classList.remove('active');
    }
  });

  // Refresh charts for the newly activated tab
  updateChartsForActiveTab();
  
  // Force size recalculations for ApexCharts now that containers are active (display: flex/grid)
  setTimeout(() => {
    window.dispatchEvent(new Event('resize'));
  }, 50);
}

// Reset all filters to default values
function resetFilters() {
  appState.filters = {
    city: 'All',
    cuisines: ['Biryani', 'Chinese', 'Desserts', 'Fast Food', 'North Indian', 'South Indian'],
    dayType: 'All',
    weather: 'All',
    discount: 'All',
    maxAge: 60,
    searchQuery: ''
  };
  
  appState.pagination.currentPage = 1;

  // Sync controls UI elements
  document.getElementById('filter-city').value = 'All';
  document.getElementById('filter-discount').value = 'All';
  document.getElementById('filter-age-max').value = 60;
  document.getElementById('age-max-value').textContent = 60;
  
  document.querySelectorAll('#cuisine-group input[type="checkbox"]').forEach(cb => {
    cb.checked = true;
  });

  document.getElementById('day-all').checked = true;
  document.getElementById('weather-all').checked = true;
  document.getElementById('search-input').value = '';

  onFilterChange();
}

// Action when any filter changes
function onFilterChange() {
  appState.pagination.currentPage = 1; // Reset pagination page
  applyFilters();
}

// Fetch and Parse Dataset
function loadDataset() {
  const statusEl = document.getElementById('loader-status');
  const spinnerEl = document.getElementById('loader-spinner');
  const fallbackEl = document.getElementById('fallback-upload');
  
  statusEl.textContent = 'Loading dataset from storage...';

  // Fetch the CSV file directly from the local directory
  fetch('food_ordering_behavior_dataset.csv')
    .then(response => {
      if (!response.ok) {
        throw new Error('Failed to load dataset file (Status ' + response.status + '): ' + response.statusText);
      }
      return response.text();
    })
    .then(csvText => {
      parseAndInitialize(csvText);
    })
    .catch(error => {
      console.error('Fetch error:', error);
      if (spinnerEl) spinnerEl.style.display = 'none';
      
      statusEl.innerHTML = `
        <span style="color: var(--accent-red); font-weight: 600; font-size: 16px;">Database Engine Failure</span>
        <br>
        <span style="color: var(--text-secondary); font-size: 12px; margin-top: 4px; display: inline-block;">
          Reason: CORS policy block (file:// protocol) or missing CSV file.
        </span>
      `;
      
      // Make the manual CSV browse fallback visible
      if (fallbackEl) fallbackEl.style.display = 'block';
    });
}

// Parse CSV text and initialize dashboard
function parseAndInitialize(csvText) {
  const statusEl = document.getElementById('loader-status');
  const spinnerEl = document.getElementById('loader-spinner');
  const loader = document.getElementById('loader-overlay');
  
  if (spinnerEl) spinnerEl.style.display = 'block';
  statusEl.textContent = 'Parsing 50,000+ customer records...';
  
  Papa.parse(csvText, {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
    complete: (results) => {
      appState.rawDataset = results.data;
      
      // Render Lucide icons
      lucide.createIcons();
      
      // Initial Filters Apply
      applyFilters(true); // true indicates initial layout setup
      
      // Fade out loader screen
      if (loader) {
        loader.style.opacity = '0';
        setTimeout(() => {
          loader.style.visibility = 'hidden';
        }, 500);
      }
    },
    error: (error) => {
      if (spinnerEl) spinnerEl.style.display = 'none';
      statusEl.textContent = 'Error parsing dataset: ' + error.message;
      console.error(error);
    }
  });
}

// Core Filters Processor
function applyFilters(isInitialization = false) {
  const f = appState.filters;
  
  appState.filteredDataset = appState.rawDataset.filter(item => {
    // 1. City Filter
    if (f.city !== 'All' && item.city !== f.city) return false;
    
    // 2. Cuisine Filter
    if (f.cuisines.length === 0) return false; 
    if (!f.cuisines.includes(item.cuisine)) return false;
    
    // 3. Day Type Filter
    if (f.dayType !== 'All' && item.day_type !== f.dayType) return false;
    
    // 4. Weather Filter
    if (f.weather !== 'All' && item.rainy_weather !== f.weather) return false;
    
    // 5. Discount Filter
    if (f.discount !== 'All' && item.discount_applied !== f.discount) return false;
    
    // 6. Age Slider
    if (item.age > f.maxAge) return false;
    
    // 7. Search Input (Order ID or User ID)
    if (f.searchQuery !== '') {
      const orderIdStr = String(item.order_id);
      const userIdStr = String(item.user_id);
      if (!orderIdStr.includes(f.searchQuery) && !userIdStr.includes(f.searchQuery)) {
        return false;
      }
    }
    
    return true;
  });

  // Calculate & Refresh KPIs across all views
  updateKPIs();
  
  // Refresh Active Tab charts (Instantiates charts on demand)
  updateChartsForActiveTab();
  
  // Refresh Data Explorer Table
  updateTable();
}

// Aggregate Calculations for Multi-Tab KPIs
// Runs in O(N) complexity inside a single pass for extreme client-side performance
function updateKPIs() {
  const len = appState.filteredDataset.length;
  
  // Global dashboard summary text updates
  document.getElementById('stats-summary').textContent = `Analyzing ${len.toLocaleString()} orders meeting filters`;
  
  // 1. Reset metrics if empty filtered set
  if (len === 0) {
    const kpiElements = [
      'kpi-overview-orders', 'kpi-overview-aov', 'kpi-overview-fee', 'kpi-overview-rating', 'kpi-overview-repeat',
      'kpi-analyst-revenue', 'kpi-analyst-aov', 'kpi-analyst-highvalue', 'kpi-analyst-promo',
      'kpi-ops-time', 'kpi-ops-inefficient', 'kpi-ops-peak', 'kpi-ops-fee',
      'kpi-cust-rating', 'kpi-cust-satisfied', 'kpi-cust-repeat', 'kpi-cust-aov'
    ];
    kpiElements.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = id.includes('rating') ? '0.0' : id.includes('percent') || id.includes('promo') || id.includes('satisfied') || id.includes('repeat') || id.includes('inefficient') ? '0%' : '₹0';
    });
    return;
  }
  
  // 2. Metrics accumulators
  let totalRevenue = 0;
  let totalDeliveryFee = 0;
  let totalRating = 0;
  let ratingCount = 0;
  let repeatOrdersCount = 0;
  let discountedOrdersCount = 0;
  let highValueOrdersCount = 0; // order_value >= 700
  let totalDeliveryTime = 0;
  let slowDeliveriesCount = 0; // time_taken_to_order >= 10 mins
  let highRatingCount = 0; // rating_given >= 4
  let repeatRevenue = 0;
  let repeatRevenueCount = 0;
  
  const timeCounts = { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 };
  
  for (let i = 0; i < len; i++) {
    const row = appState.filteredDataset[i];
    const val = row.order_value || 0;
    const fee = row.delivery_fee || 0;
    const rating = row.rating_given;
    const isRepeat = row.is_repeat_order === 'Yes';
    const isPromo = row.discount_applied === 'Yes';
    const delTime = row.time_taken_to_order || 0;
    const oTime = row.order_time;
    
    totalRevenue += val;
    totalDeliveryFee += fee;
    
    if (rating !== null && rating !== undefined) {
      totalRating += rating;
      ratingCount++;
      if (rating >= 4) {
        highRatingCount++;
      }
    }
    
    if (isRepeat) {
      repeatOrdersCount++;
      repeatRevenue += val;
      repeatRevenueCount++;
    }
    
    if (isPromo) {
      discountedOrdersCount++;
    }
    
    if (val >= 700) {
      highValueOrdersCount++;
    }
    
    totalDeliveryTime += delTime;
    if (delTime >= 10) {
      slowDeliveriesCount++;
    }
    
    if (timeCounts[oTime] !== undefined) {
      timeCounts[oTime]++;
    }
  }
  
  // 3. Compute Averages
  const aov = Math.round(totalRevenue / len);
  const avgFee = Math.round(totalDeliveryFee / len);
  const avgRating = ratingCount > 0 ? (totalRating / ratingCount).toFixed(1) : '0.0';
  const repeatRate = Math.round((repeatOrdersCount / len) * 100);
  
  const promoPercent = Math.round((discountedOrdersCount / len) * 100);
  
  const avgDelTime = (totalDeliveryTime / len).toFixed(1);
  const inefficientPercent = Math.round((slowDeliveriesCount / len) * 100);
  
  let peakWorkloadHour = 'Evening';
  let maxTimeCount = -1;
  for (const [key, count] of Object.entries(timeCounts)) {
    if (count > maxTimeCount) {
      maxTimeCount = count;
      peakWorkloadHour = key;
    }
  }
  
  const satisfiedPercent = ratingCount > 0 ? Math.round((highRatingCount / ratingCount) * 100) : 0;
  const avgRepeatAOV = repeatRevenueCount > 0 ? Math.round(repeatRevenue / repeatRevenueCount) : 0;
  
  // 4. Update Tab 1 (Overview) KPIs
  document.getElementById('kpi-overview-orders').textContent = len.toLocaleString();
  document.getElementById('kpi-overview-aov').textContent = `₹${aov}`;
  document.getElementById('kpi-overview-fee').textContent = `₹${avgFee}`;
  document.getElementById('kpi-overview-rating').textContent = avgRating;
  document.getElementById('kpi-overview-repeat').textContent = `${repeatRate}%`;
  
  // 5. Update Tab 2 (Business Analyst) KPIs
  document.getElementById('kpi-analyst-revenue').textContent = `₹${totalRevenue.toLocaleString()}`;
  document.getElementById('kpi-analyst-aov').textContent = `₹${aov}`;
  document.getElementById('kpi-analyst-highvalue').textContent = highValueOrdersCount.toLocaleString();
  document.getElementById('kpi-analyst-promo').textContent = `${promoPercent}%`;
  
  // 6. Update Tab 3 (Operations) KPIs
  document.getElementById('kpi-ops-time').textContent = `${avgDelTime}m`;
  document.getElementById('kpi-ops-inefficient').textContent = `${inefficientPercent}%`;
  document.getElementById('kpi-ops-peak').textContent = peakWorkloadHour;
  document.getElementById('kpi-ops-fee').textContent = `₹${avgFee}`;
  
  // 7. Update Tab 4 (Customer) KPIs
  document.getElementById('kpi-cust-rating').textContent = avgRating;
  document.getElementById('kpi-cust-satisfied').textContent = `${satisfiedPercent}%`;
  document.getElementById('kpi-cust-repeat').textContent = `${repeatRate}%`;
  document.getElementById('kpi-cust-aov').textContent = `₹${avgRepeatAOV}`;
}

// Instantiates ApexCharts dynamically on demand as the user selects tabs.
// This prevents layout display sizing bugs in hidden DOM containers.
function initTabCharts(tabId) {
  const cTheme = chartColors[appState.theme];
  
  if (tabId === 'overview') {
    if (appState.charts.cuisine) return; // Tab charts already initialized
    
    // Chart 1: Cuisine preference (Overview Dual Axis)
    const cuisineOptions = {
      chart: { type: 'line', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      stroke: { width: [0, 3], curve: 'smooth' },
      colors: [cTheme.palette[0], cTheme.palette[2]],
      fill: { opacity: [0.85, 1] },
      series: [], 
      xaxis: { categories: [], labels: { style: { colors: cTheme.text } } },
      yaxis: [
        { title: { text: 'Order Volume', style: { color: cTheme.palette[0] } }, labels: { style: { colors: cTheme.text } } },
        { opposite: true, title: { text: 'Average Order Value (₹)', style: { color: cTheme.palette[2] } }, labels: { style: { colors: cTheme.text } } }
      ],
      tooltip: { theme: cTheme.tooltipTheme },
      grid: { borderColor: cTheme.border },
      legend: { labels: { colors: cTheme.text } }
    };
    appState.charts.cuisine = new ApexCharts(document.getElementById('chart-overview-cuisine'), cuisineOptions);
    appState.charts.cuisine.render();

    // Chart 2: City distribution (Donut)
    const cityOptions = {
      chart: { type: 'donut', height: 350, fontFamily: 'Inter, sans-serif', background: 'transparent' },
      colors: cTheme.palette,
      series: [],
      labels: [],
      plotOptions: {
        pie: {
          donut: {
            size: '70%',
            labels: {
              show: true,
              total: {
                show: true,
                label: 'Total Orders',
                color: cTheme.text,
                formatter: function (w) {
                  return w.globals.seriesTotals.reduce((a, b) => a + b, 0).toLocaleString();
                }
              },
              value: { color: cTheme.text }
            }
          }
        }
      },
      tooltip: { theme: cTheme.tooltipTheme },
      legend: { position: 'bottom', labels: { colors: cTheme.text } }
    };
    appState.charts.city = new ApexCharts(document.getElementById('chart-overview-city'), cityOptions);
    appState.charts.city.render();

    // Chart 3: Mood vs Hunger Stacked Column
    const moodOptions = {
      chart: { type: 'bar', height: 350, stacked: true, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      colors: [cTheme.palette[1], cTheme.palette[3], cTheme.palette[4]],
      series: [],
      xaxis: { categories: [], labels: { style: { colors: cTheme.text } } },
      yaxis: { title: { text: 'Orders Count', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme },
      legend: { position: 'top', labels: { colors: cTheme.text } }
    };
    appState.charts.mood = new ApexCharts(document.getElementById('chart-overview-mood'), moodOptions);
    appState.charts.mood.render();

    // Chart 4: Weather Impacts Grouped Column
    const weatherOptions = {
      chart: { type: 'bar', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      colors: [cTheme.palette[0], cTheme.palette[2]],
      series: [],
      xaxis: { categories: ['Clear Weather', 'Rainy Weather'], labels: { style: { colors: cTheme.text } } },
      yaxis: { title: { text: 'Value (₹)', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme },
      legend: { position: 'top', labels: { colors: cTheme.text } }
    };
    appState.charts.weather = new ApexCharts(document.getElementById('chart-overview-weather'), weatherOptions);
    appState.charts.weather.render();

    // Chart 5: Social Dynamics (Dining Company) (Horizontal Bar)
    const socialOptions = {
      chart: { type: 'bar', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      plotOptions: { bar: { horizontal: true, barHeight: '60%', borderRadius: 4 } },
      colors: [cTheme.palette[3]],
      series: [],
      xaxis: { min: 0, max: 5, title: { text: 'Average Rating Given', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      yaxis: { labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme }
    };
    appState.charts.social = new ApexCharts(document.getElementById('chart-overview-social'), socialOptions);
    appState.charts.social.render();
  }
  
  else if (tabId === 'analyst') {
    if (appState.charts.analystCuisineMeal) return;

    // BA Chart 1: Cuisine preference by Meal Type (Stacked Column)
    const cuisineMealOptions = {
      chart: { type: 'bar', height: 350, stacked: true, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      colors: cTheme.palette,
      series: [],
      xaxis: { categories: ['Breakfast', 'Lunch', 'Snacks', 'Dinner'], labels: { style: { colors: cTheme.text } } },
      yaxis: { title: { text: 'Orders Volume', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme },
      legend: { position: 'top', labels: { colors: cTheme.text } }
    };
    appState.charts.analystCuisineMeal = new ApexCharts(document.getElementById('chart-analyst-cuisine-meal'), cuisineMealOptions);
    appState.charts.analystCuisineMeal.render();

    // BA Chart 2: City revenue contribution (Horizontal Bar)
    const cityRevenueOptions = {
      chart: { type: 'bar', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      plotOptions: { bar: { horizontal: true, borderRadius: 4 } },
      colors: [cTheme.palette[1]],
      series: [],
      xaxis: { title: { text: 'Total Revenue (₹)', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text }, formatter: (v) => '₹' + v.toLocaleString() } },
      yaxis: { labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme, y: { formatter: (v) => '₹' + v.toLocaleString() } }
    };
    appState.charts.analystCityRevenue = new ApexCharts(document.getElementById('chart-analyst-city-revenue'), cityRevenueOptions);
    appState.charts.analystCityRevenue.render();

    // BA Chart 3: Weekdays vs Weekend demand (Grouped Column)
    const dayDemandOptions = {
      chart: { type: 'bar', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      colors: [cTheme.palette[0], cTheme.palette[4]],
      series: [],
      xaxis: { categories: [], labels: { style: { colors: cTheme.text } } },
      yaxis: { title: { text: 'Orders Volume', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme },
      legend: { position: 'top', labels: { colors: cTheme.text } }
    };
    appState.charts.analystDayDemand = new ApexCharts(document.getElementById('chart-analyst-day-demand'), dayDemandOptions);
    appState.charts.analystDayDemand.render();

    // BA Chart 4: Discount Revenue Share (Donut)
    const promoShareOptions = {
      chart: { type: 'donut', height: 350, fontFamily: 'Inter, sans-serif', background: 'transparent' },
      colors: [cTheme.palette[3], cTheme.palette[5]],
      series: [],
      labels: ['Discount Applied', 'No Discount'],
      plotOptions: {
        pie: {
          donut: {
            size: '70%',
            labels: {
              show: true,
              total: {
                show: true,
                label: 'Total Revenue',
                color: cTheme.text,
                formatter: function (w) {
                  const val = w.globals.seriesTotals.reduce((a, b) => a + b, 0);
                  return '₹' + val.toLocaleString();
                }
              },
              value: { color: cTheme.text, formatter: (v) => '₹' + v.toLocaleString() }
            }
          }
        }
      },
      tooltip: { theme: cTheme.tooltipTheme, y: { formatter: (v) => '₹' + v.toLocaleString() } },
      legend: { position: 'bottom', labels: { colors: cTheme.text } }
    };
    appState.charts.analystPromoShare = new ApexCharts(document.getElementById('chart-analyst-promo-share'), promoShareOptions);
    appState.charts.analystPromoShare.render();
  }
  
  else if (tabId === 'operations') {
    if (appState.charts.opsTimeDist) return;

    // Ops Chart 1: Delivery Time Distribution (Histogram style)
    const timeDistOptions = {
      chart: { type: 'bar', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      colors: [cTheme.palette[0]],
      series: [],
      xaxis: { title: { text: 'Delivery Time (minutes)', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      yaxis: { title: { text: 'Number of Deliveries', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme },
      plotOptions: { bar: { borderRadius: 4, columnWidth: '70%' } }
    };
    appState.charts.opsTimeDist = new ApexCharts(document.getElementById('chart-ops-time-dist'), timeDistOptions);
    appState.charts.opsTimeDist.render();

    // Ops Chart 2: Avg Delivery Time by City (Column)
    const cityTimeOptions = {
      chart: { type: 'bar', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      colors: [cTheme.palette[2]],
      series: [],
      xaxis: { categories: [], labels: { style: { colors: cTheme.text } } },
      yaxis: { title: { text: 'Average Delivery Time (mins)', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme, y: { formatter: (v) => v + ' mins' } }
    };
    appState.charts.opsCityTime = new ApexCharts(document.getElementById('chart-ops-city-time'), cityTimeOptions);
    appState.charts.opsCityTime.render();

    // Ops Chart 3: Workload distribution by Order Time & City (Stacked Column)
    const workloadOptions = {
      chart: { type: 'bar', height: 350, stacked: true, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      colors: cTheme.palette,
      series: [],
      xaxis: { categories: ['Morning', 'Afternoon', 'Evening', 'Night'], labels: { style: { colors: cTheme.text } } },
      yaxis: { title: { text: 'Deliveries Volume', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme },
      legend: { position: 'top', labels: { colors: cTheme.text } }
    };
    appState.charts.opsWorkload = new ApexCharts(document.getElementById('chart-ops-workload'), workloadOptions);
    appState.charts.opsWorkload.render();

    // Ops Chart 4: Rainy Weather Delays Impact (Grouped Column)
    const weatherTimeOptions = {
      chart: { type: 'bar', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      colors: [cTheme.palette[3], cTheme.palette[5]],
      series: [],
      xaxis: { categories: [], labels: { style: { colors: cTheme.text } } },
      yaxis: { title: { text: 'Avg Delivery Time (mins)', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme, y: { formatter: (v) => v + ' mins' } },
      legend: { position: 'top', labels: { colors: cTheme.text } }
    };
    appState.charts.opsWeatherTime = new ApexCharts(document.getElementById('chart-ops-weather-time'), weatherTimeOptions);
    appState.charts.opsWeatherTime.render();
  }
  
  else if (tabId === 'customer') {
    if (appState.charts.custRatingTime) return;

    // Cust Chart 1: Customer Rating vs Delivery Time (Line chart)
    const ratingTimeOptions = {
      chart: { type: 'line', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      stroke: { width: 3, curve: 'smooth' },
      colors: [cTheme.palette[0]],
      series: [],
      xaxis: { title: { text: 'Delivery Time (minutes)', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      yaxis: { min: 1, max: 5, title: { text: 'Avg Rating Given (Stars)', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme, y: { formatter: (v) => v.toFixed(2) + ' ★' } }
    };
    appState.charts.custRatingTime = new ApexCharts(document.getElementById('chart-cust-rating-time'), ratingTimeOptions);
    appState.charts.custRatingTime.render();

    // Cust Chart 2: Social Dynamics ratings (Horizontal Bar)
    const socialRatingOptions = {
      chart: { type: 'bar', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      plotOptions: { bar: { horizontal: true, barHeight: '55%', borderRadius: 4 } },
      colors: [cTheme.palette[4]],
      series: [],
      xaxis: { min: 0, max: 5, title: { text: 'Avg Rating Given', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      yaxis: { labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme, y: { formatter: (v) => v + ' ★' } }
    };
    appState.charts.custSocialRating = new ApexCharts(document.getElementById('chart-cust-social-rating'), socialRatingOptions);
    appState.charts.custSocialRating.render();

    // Cust Chart 3: Cuisine Value vs Rating Profiles (Dual Axis Column/Line)
    const cuisinePriceOptions = {
      chart: { type: 'line', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      stroke: { width: [0, 3], curve: 'smooth' },
      colors: [cTheme.palette[1], cTheme.palette[3]],
      fill: { opacity: [0.85, 1] },
      series: [],
      xaxis: { categories: [], labels: { style: { colors: cTheme.text } } },
      yaxis: [
        { title: { text: 'Average Order Value (₹)', style: { color: cTheme.palette[1] } }, labels: { style: { colors: cTheme.text } } },
        { opposite: true, min: 1, max: 5, title: { text: 'Average Rating Given', style: { color: cTheme.palette[3] } }, labels: { style: { colors: cTheme.text } } }
      ],
      tooltip: { theme: cTheme.tooltipTheme },
      grid: { borderColor: cTheme.border },
      legend: { labels: { colors: cTheme.text } }
    };
    appState.charts.custCuisinePrice = new ApexCharts(document.getElementById('chart-cust-cuisine-price'), cuisinePriceOptions);
    appState.charts.custCuisinePrice.render();

    // Cust Chart 4: Satisfaction scores across Meal Times (Column)
    const mealRatingOptions = {
      chart: { type: 'bar', height: 350, fontFamily: 'Inter, sans-serif', toolbar: { show: false }, background: 'transparent' },
      colors: [cTheme.palette[2]],
      series: [],
      xaxis: { categories: ['Breakfast', 'Lunch', 'Snacks', 'Dinner'], labels: { style: { colors: cTheme.text } } },
      yaxis: { min: 1, max: 5, title: { text: 'Avg Rating Given', style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
      grid: { borderColor: cTheme.border },
      tooltip: { theme: cTheme.tooltipTheme, y: { formatter: (v) => v + ' ★' } },
      plotOptions: { bar: { borderRadius: 4 } }
    };
    appState.charts.custMealRating = new ApexCharts(document.getElementById('chart-cust-meal-rating'), mealRatingOptions);
    appState.charts.custMealRating.render();
  }
}

// Chart Data Processors for current Active Tab
function updateChartsForActiveTab() {
  const len = appState.filteredDataset.length;
  const tabId = appState.activeTab;
  
  // Instantiate tab charts if not built yet
  initTabCharts(tabId);
  
  // Handle empty dataset state
  if (len === 0) {
    clearActiveTabCharts(tabId);
    return;
  }

  const cuisines = ['Biryani', 'Chinese', 'Desserts', 'Fast Food', 'North Indian', 'South Indian'];
  const cities = ['Bangalore', 'Chandigarh', 'Delhi', 'Hyderabad', 'Mumbai', 'Pune'];
  const companies = ['Alone', 'Friends', 'Family', 'Partner'];
  const mealTypes = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];
  const times = ['Morning', 'Afternoon', 'Evening', 'Night'];

  // Tab 1: Executive Overview Processing
  if (tabId === 'overview') {
    const cuisineCounts = [0, 0, 0, 0, 0, 0];
    const cuisineValues = [0, 0, 0, 0, 0, 0];
    const cityCounts = [0, 0, 0, 0, 0, 0];
    
    const moodHungerMap = {
      Celebrating: { High: 0, Medium: 0, Low: 0 },
      Lazy: { High: 0, Medium: 0, Low: 0 },
      Happy: { High: 0, Medium: 0, Low: 0 },
      Stressed: { High: 0, Medium: 0, Low: 0 }
    };

    let clearCount = 0, clearValue = 0, clearFee = 0;
    let rainyCount = 0, rainyValue = 0, rainyFee = 0;

    const companyCounts = [0, 0, 0, 0];
    const companyRatings = [0, 0, 0, 0];

    for (let i = 0; i < len; i++) {
      const row = appState.filteredDataset[i];
      
      const cIdx = cuisines.indexOf(row.cuisine);
      if (cIdx !== -1) {
        cuisineCounts[cIdx]++;
        cuisineValues[cIdx] += row.order_value || 0;
      }

      const cityIdx = cities.indexOf(row.city);
      if (cityIdx !== -1) {
        cityCounts[cityIdx]++;
      }

      if (moodHungerMap[row.mood] && row.hunger_level) {
        moodHungerMap[row.mood][row.hunger_level]++;
      }

      if (row.rainy_weather === 'Yes') {
        rainyCount++;
        rainyValue += row.order_value || 0;
        rainyFee += row.delivery_fee || 0;
      } else {
        clearCount++;
        clearValue += row.order_value || 0;
        clearFee += row.delivery_fee || 0;
      }

      const coIdx = companies.indexOf(row.company);
      if (coIdx !== -1) {
        companyCounts[coIdx]++;
        companyRatings[coIdx] += row.rating_given || 0;
      }
    }

    const avgCuisineValues = cuisines.map((_, idx) => {
      return cuisineCounts[idx] > 0 ? Math.round(cuisineValues[idx] / cuisineCounts[idx]) : 0;
    });

    const avgClearValue = clearCount > 0 ? Math.round(clearValue / clearCount) : 0;
    const avgClearFee = clearCount > 0 ? Math.round(clearFee / clearCount) : 0;
    const avgRainyValue = rainyCount > 0 ? Math.round(rainyValue / rainyCount) : 0;
    const avgRainyFee = rainyCount > 0 ? Math.round(rainyFee / rainyCount) : 0;

    const avgCompanyRatings = companies.map((_, idx) => {
      return companyCounts[idx] > 0 ? parseFloat((companyRatings[idx] / companyCounts[idx]).toFixed(2)) : 0;
    });

    // Update charts in view
    appState.charts.cuisine.updateOptions({ xaxis: { categories: cuisines } });
    appState.charts.cuisine.updateSeries([
      { name: 'Order Volume', type: 'column', data: cuisineCounts },
      { name: 'Average Order Value (₹)', type: 'line', data: avgCuisineValues }
    ]);

    appState.charts.city.updateOptions({ labels: cities });
    appState.charts.city.updateSeries(cityCounts);

    const moodsList = ['Celebrating', 'Lazy', 'Happy', 'Stressed'];
    appState.charts.mood.updateOptions({ xaxis: { categories: moodsList } });
    appState.charts.mood.updateSeries([
      { name: 'High Hunger', data: moodsList.map(m => moodHungerMap[m].High) },
      { name: 'Medium Hunger', data: moodsList.map(m => moodHungerMap[m].Medium) },
      { name: 'Low Hunger', data: moodsList.map(m => moodHungerMap[m].Low) }
    ]);

    appState.charts.weather.updateSeries([
      { name: 'Avg Order Value (AOV)', data: [avgClearValue, avgRainyValue] },
      { name: 'Avg Delivery Fee', data: [avgClearFee, avgRainyFee] }
    ]);

    appState.charts.social.updateOptions({ yaxis: { categories: companies } });
    appState.charts.social.updateSeries([{ name: 'Avg Rating Given', data: avgCompanyRatings }]);
  }
  
  // Tab 2: Business Analyst Processing
  else if (tabId === 'analyst') {
    const cuisineMealCounts = {};
    cuisines.forEach(c => {
      cuisineMealCounts[c] = { Breakfast: 0, Lunch: 0, Snacks: 0, Dinner: 0 };
    });

    const cityRevenues = [0, 0, 0, 0, 0, 0];
    const weekdayCuisineCounts = [0, 0, 0, 0, 0, 0];
    const weekendCuisineCounts = [0, 0, 0, 0, 0, 0];
    
    let discountRevenue = 0;
    let normalRevenue = 0;

    for (let i = 0; i < len; i++) {
      const row = appState.filteredDataset[i];
      const val = row.order_value || 0;

      // 1. Cuisine vs Meal Type
      if (cuisineMealCounts[row.cuisine] && mealTypes.includes(row.meal_type)) {
        cuisineMealCounts[row.cuisine][row.meal_type]++;
      }

      // 2. City Revenue
      const cityIdx = cities.indexOf(row.city);
      if (cityIdx !== -1) {
        cityRevenues[cityIdx] += val;
      }

      // 3. Day demand
      const cIdx = cuisines.indexOf(row.cuisine);
      if (cIdx !== -1) {
        if (row.day_type === 'Weekday') {
          weekdayCuisineCounts[cIdx]++;
        } else if (row.day_type === 'Weekend') {
          weekendCuisineCounts[cIdx]++;
        }
      }

      // 4. Discount revenue share
      if (row.discount_applied === 'Yes') {
        discountRevenue += val;
      } else {
        normalRevenue += val;
      }
    }

    appState.charts.analystCuisineMeal.updateSeries(
      cuisines.map(c => ({
        name: c,
        data: mealTypes.map(m => cuisineMealCounts[c][m])
      }))
    );

    appState.charts.analystCityRevenue.updateOptions({ yaxis: { categories: cities } });
    appState.charts.analystCityRevenue.updateSeries([{ name: 'Total Revenue (₹)', data: cityRevenues }]);

    appState.charts.analystDayDemand.updateOptions({ xaxis: { categories: cuisines } });
    appState.charts.analystDayDemand.updateSeries([
      { name: 'Weekday Orders', data: weekdayCuisineCounts },
      { name: 'Weekend Orders', data: weekendCuisineCounts }
    ]);

    appState.charts.analystPromoShare.updateSeries([discountRevenue, normalRevenue]);
  }
  
  // Tab 3: Operations Manager Processing
  else if (tabId === 'operations') {
    const timeDistCounts = Array(14).fill(0);
    const cityTimeSums = Array(6).fill(0);
    const cityTimeCounts = Array(6).fill(0);
    
    const workloadCounts = {};
    cities.forEach(c => {
      workloadCounts[c] = { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 };
    });

    const weatherTimeSums = {};
    cities.forEach(c => {
      weatherTimeSums[c] = { ClearSum: 0, ClearCount: 0, RainySum: 0, RainyCount: 0 };
    });

    for (let i = 0; i < len; i++) {
      const row = appState.filteredDataset[i];
      const deliveryTime = row.time_taken_to_order || 0;
      const cityIdx = cities.indexOf(row.city);

      // 1. Delivery distribution (1 to 14 mins)
      if (deliveryTime >= 1 && deliveryTime <= 14) {
        timeDistCounts[deliveryTime - 1]++;
      }

      if (cityIdx !== -1) {
        // 2. City time
        cityTimeSums[cityIdx] += deliveryTime;
        cityTimeCounts[cityIdx]++;

        // 3. Workload workloadCounts
        if (times.includes(row.order_time)) {
          workloadCounts[row.city][row.order_time]++;
        }

        // 4. Rainy impact sums
        if (row.rainy_weather === 'Yes') {
          weatherTimeSums[row.city].RainySum += deliveryTime;
          weatherTimeSums[row.city].RainyCount++;
        } else {
          weatherTimeSums[row.city].ClearSum += deliveryTime;
          weatherTimeSums[row.city].ClearCount++;
        }
      }
    }

    const avgCityTimes = cities.map((_, idx) => {
      return cityTimeCounts[idx] > 0 ? parseFloat((cityTimeSums[idx] / cityTimeCounts[idx]).toFixed(1)) : 0;
    });

    const clearTimes = cities.map(c => {
      const data = weatherTimeSums[c];
      return data.ClearCount > 0 ? parseFloat((data.ClearSum / data.ClearCount).toFixed(1)) : 0;
    });

    const rainyTimes = cities.map(c => {
      const data = weatherTimeSums[c];
      return data.RainyCount > 0 ? parseFloat((data.RainySum / data.RainyCount).toFixed(1)) : 0;
    });

    appState.charts.opsTimeDist.updateOptions({ xaxis: { categories: Array(14).fill().map((_, idx) => (idx + 1) + 'm') } });
    appState.charts.opsTimeDist.updateSeries([{ name: 'Orders Count', data: timeDistCounts }]);

    appState.charts.opsCityTime.updateOptions({ xaxis: { categories: cities } });
    appState.charts.opsCityTime.updateSeries([{ name: 'Avg Delivery Time (mins)', data: avgCityTimes }]);

    appState.charts.opsWorkload.updateSeries(
      cities.map(c => ({
        name: c,
        data: times.map(t => workloadCounts[c][t])
      }))
    );

    appState.charts.opsWeatherTime.updateOptions({ xaxis: { categories: cities } });
    appState.charts.opsWeatherTime.updateSeries([
      { name: 'Avg Time (Clear Weather)', data: clearTimes },
      { name: 'Avg Time (Rainy Weather)', data: rainyTimes }
    ]);
  }
  
  // Tab 4: Customer Experience Processing
  else if (tabId === 'customer') {
    const timeRatingSums = Array(14).fill(0);
    const timeRatingCounts = Array(14).fill(0);

    const companyRatingSums = Array(4).fill(0);
    const companyRatingCounts = Array(4).fill(0);

    const cuisineValueSums = Array(6).fill(0);
    const cuisineRatingSums = Array(6).fill(0);
    const cuisineCounts = Array(6).fill(0);

    const mealRatingSums = Array(4).fill(0);
    const mealRatingCounts = Array(4).fill(0);

    for (let i = 0; i < len; i++) {
      const row = appState.filteredDataset[i];
      const deliveryTime = row.time_taken_to_order || 0;
      const rating = row.rating_given || 0;
      const val = row.order_value || 0;

      // 1. Rating vs Time
      if (deliveryTime >= 1 && deliveryTime <= 14) {
        timeRatingSums[deliveryTime - 1] += rating;
        timeRatingCounts[deliveryTime - 1]++;
      }

      // 2. Social companion
      const coIdx = companies.indexOf(row.company);
      if (coIdx !== -1) {
        companyRatingSums[coIdx] += rating;
        companyRatingCounts[coIdx]++;
      }

      // 3. Cuisine profile
      const cIdx = cuisines.indexOf(row.cuisine);
      if (cIdx !== -1) {
        cuisineCounts[cIdx]++;
        cuisineValueSums[cIdx] += val;
        cuisineRatingSums[cIdx] += rating;
      }

      // 4. Meal time rating
      const mIdx = mealTypes.indexOf(row.meal_type);
      if (mIdx !== -1) {
        mealRatingSums[mIdx] += rating;
        mealRatingCounts[mIdx]++;
      }
    }

    const avgRatingsByTime = Array(14).fill().map((_, idx) => {
      return timeRatingCounts[idx] > 0 ? parseFloat((timeRatingSums[idx] / timeRatingCounts[idx]).toFixed(2)) : 0;
    });

    const avgRatingsByCompany = companies.map((_, idx) => {
      return companyRatingCounts[idx] > 0 ? parseFloat((companyRatingSums[idx] / companyRatingCounts[idx]).toFixed(2)) : 0;
    });

    const avgCuisineAOV = cuisines.map((_, idx) => {
      return cuisineCounts[idx] > 0 ? Math.round(cuisineValueSums[idx] / cuisineCounts[idx]) : 0;
    });

    const avgCuisineRatings = cuisines.map((_, idx) => {
      return cuisineCounts[idx] > 0 ? parseFloat((cuisineRatingSums[idx] / cuisineCounts[idx]).toFixed(2)) : 0;
    });

    const avgRatingsByMeal = mealTypes.map((_, idx) => {
      return mealRatingCounts[idx] > 0 ? parseFloat((mealRatingSums[idx] / mealRatingCounts[idx]).toFixed(2)) : 0;
    });

    appState.charts.custRatingTime.updateOptions({ xaxis: { categories: Array(14).fill().map((_, idx) => (idx + 1) + 'm') } });
    appState.charts.custRatingTime.updateSeries([{ name: 'Avg Rating Given', data: avgRatingsByTime }]);

    appState.charts.custSocialRating.updateOptions({ yaxis: { categories: companies } });
    appState.charts.custSocialRating.updateSeries([{ name: 'Avg Rating Given', data: avgRatingsByCompany }]);

    appState.charts.custCuisinePrice.updateOptions({ xaxis: { categories: cuisines } });
    appState.charts.custCuisinePrice.updateSeries([
      { name: 'Avg Order Value (AOV)', type: 'column', data: avgCuisineAOV },
      { name: 'Avg Rating Given', type: 'line', data: avgCuisineRatings }
    ]);

    appState.charts.custMealRating.updateSeries([{ name: 'Avg Rating Given', data: avgRatingsByMeal }]);
  }
}

// Clears visual charts on empty filtered data query
function clearActiveTabCharts(tabId) {
  if (tabId === 'overview') {
    appState.charts.cuisine.updateSeries([{ name: 'Order Volume', type: 'column', data: [] }, { name: 'Average Order Value (₹)', type: 'line', data: [] }]);
    appState.charts.city.updateSeries([]);
    appState.charts.mood.updateSeries([]);
    appState.charts.weather.updateSeries([]);
    appState.charts.social.updateSeries([]);
  } else if (tabId === 'analyst') {
    appState.charts.analystCuisineMeal.updateSeries([]);
    appState.charts.analystCityRevenue.updateSeries([]);
    appState.charts.analystDayDemand.updateSeries([]);
    appState.charts.analystPromoShare.updateSeries([]);
  } else if (tabId === 'operations') {
    appState.charts.opsTimeDist.updateSeries([]);
    appState.charts.opsCityTime.updateSeries([]);
    appState.charts.opsWorkload.updateSeries([]);
    appState.charts.opsWeatherTime.updateSeries([]);
  } else if (tabId === 'customer') {
    appState.charts.custRatingTime.updateSeries([]);
    appState.charts.custSocialRating.updateSeries([]);
    appState.charts.custCuisinePrice.updateSeries([]);
    appState.charts.custMealRating.updateSeries([]);
  }
}

// Update charts themes dynamically when dark/light is toggled
function updateChartThemes() {
  const cTheme = chartColors[appState.theme];
  
  Object.keys(appState.charts).forEach(key => {
    const chart = appState.charts[key];
    if (!chart) return;
    
    // Core structural theme updates (forces ApexCharts styles sync)
    chart.updateOptions({
      theme: { mode: appState.theme },
      tooltip: { theme: cTheme.tooltipTheme }
    });
    
    // View-specific layout options sync
    if (key === 'cuisine') {
      chart.updateOptions({
        colors: [cTheme.palette[0], cTheme.palette[2]],
        xaxis: { labels: { style: { colors: cTheme.text } } },
        yaxis: [
          { title: { style: { color: cTheme.palette[0] } }, labels: { style: { colors: cTheme.text } } },
          { title: { style: { color: cTheme.palette[2] } }, labels: { style: { colors: cTheme.text } } }
        ],
        grid: { borderColor: cTheme.border },
        legend: { labels: { colors: cTheme.text } }
      });
    } else if (key === 'city') {
      chart.updateOptions({
        colors: cTheme.palette,
        plotOptions: { pie: { donut: { labels: { total: { color: cTheme.text }, value: { color: cTheme.text } } } } },
        legend: { labels: { colors: cTheme.text } }
      });
    } else if (key === 'mood') {
      chart.updateOptions({
        colors: [cTheme.palette[1], cTheme.palette[3], cTheme.palette[4]],
        xaxis: { labels: { style: { colors: cTheme.text } } },
        yaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border },
        legend: { labels: { colors: cTheme.text } }
      });
    } else if (key === 'weather') {
      chart.updateOptions({
        colors: [cTheme.palette[0], cTheme.palette[2]],
        xaxis: { labels: { style: { colors: cTheme.text } } },
        yaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border },
        legend: { labels: { colors: cTheme.text } }
      });
    } else if (key === 'social') {
      chart.updateOptions({
        colors: [cTheme.palette[3]],
        xaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        yaxis: { labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border }
      });
    } else if (key === 'analystCuisineMeal') {
      chart.updateOptions({
        colors: cTheme.palette,
        xaxis: { labels: { style: { colors: cTheme.text } } },
        yaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border },
        legend: { labels: { colors: cTheme.text } }
      });
    } else if (key === 'analystCityRevenue') {
      chart.updateOptions({
        colors: [cTheme.palette[1]],
        xaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        yaxis: { labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border }
      });
    } else if (key === 'analystDayDemand') {
      chart.updateOptions({
        colors: [cTheme.palette[0], cTheme.palette[4]],
        xaxis: { labels: { style: { colors: cTheme.text } } },
        yaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border },
        legend: { labels: { colors: cTheme.text } }
      });
    } else if (key === 'analystPromoShare') {
      chart.updateOptions({
        colors: [cTheme.palette[3], cTheme.palette[5]],
        plotOptions: { pie: { donut: { labels: { total: { color: cTheme.text }, value: { color: cTheme.text } } } } },
        legend: { labels: { colors: cTheme.text } }
      });
    } else if (key === 'opsTimeDist') {
      chart.updateOptions({
        colors: [cTheme.palette[0]],
        xaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        yaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border }
      });
    } else if (key === 'opsCityTime') {
      chart.updateOptions({
        colors: [cTheme.palette[2]],
        xaxis: { labels: { style: { colors: cTheme.text } } },
        yaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border }
      });
    } else if (key === 'opsWorkload') {
      chart.updateOptions({
        colors: cTheme.palette,
        xaxis: { labels: { style: { colors: cTheme.text } } },
        yaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border },
        legend: { labels: { colors: cTheme.text } }
      });
    } else if (key === 'opsWeatherTime') {
      chart.updateOptions({
        colors: [cTheme.palette[3], cTheme.palette[5]],
        xaxis: { labels: { style: { colors: cTheme.text } } },
        yaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border },
        legend: { labels: { colors: cTheme.text } }
      });
    } else if (key === 'custRatingTime') {
      chart.updateOptions({
        colors: [cTheme.palette[0]],
        xaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        yaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border }
      });
    } else if (key === 'custSocialRating') {
      chart.updateOptions({
        colors: [cTheme.palette[4]],
        xaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        yaxis: { labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border }
      });
    } else if (key === 'custCuisinePrice') {
      chart.updateOptions({
        colors: [cTheme.palette[1], cTheme.palette[3]],
        xaxis: { labels: { style: { colors: cTheme.text } } },
        yaxis: [
          { title: { style: { color: cTheme.palette[1] } }, labels: { style: { colors: cTheme.text } } },
          { title: { style: { color: cTheme.palette[3] } }, labels: { style: { colors: cTheme.text } } }
        ],
        grid: { borderColor: cTheme.border },
        legend: { labels: { colors: cTheme.text } }
      });
    } else if (key === 'custMealRating') {
      chart.updateOptions({
        colors: [cTheme.palette[2]],
        xaxis: { labels: { style: { colors: cTheme.text } } },
        yaxis: { title: { style: { color: cTheme.text } }, labels: { style: { colors: cTheme.text } } },
        grid: { borderColor: cTheme.border }
      });
    }
  });
}

// Paginated Explorer Table Operations
function updateTable() {
  const tableBody = document.getElementById('table-body');
  const paginationInfo = document.getElementById('pagination-info');
  const paginationControls = document.getElementById('pagination-controls');
  
  const filteredCount = appState.filteredDataset.length;
  
  if (filteredCount === 0) {
    tableBody.innerHTML = `<tr><td colspan="10" style="text-align: center; padding: 30px; color: var(--text-secondary);">No orders matching current filter parameters.</td></tr>`;
    paginationInfo.textContent = 'Showing 0 to 0 of 0 entries';
    paginationControls.innerHTML = '';
    return;
  }

  const p = appState.pagination;
  const totalPages = Math.ceil(filteredCount / p.pageSize);
  
  // Boundary checks
  if (p.currentPage > totalPages) {
    p.currentPage = totalPages;
  }
  if (p.currentPage < 1) {
    p.currentPage = 1;
  }

  const startIdx = (p.currentPage - 1) * p.pageSize;
  const endIdx = Math.min(startIdx + p.pageSize, filteredCount);
  
  // Render table rows
  let html = '';
  for (let i = startIdx; i < endIdx; i++) {
    const row = appState.filteredDataset[i];
    
    // Ratings stars representation
    let starsHtml = '';
    const rating = row.rating_given || 0;
    for (let r = 1; r <= 5; r++) {
      if (r <= rating) {
        starsHtml += '★';
      } else {
        starsHtml += '☆';
      }
    }

    const weatherBadge = row.rainy_weather === 'Yes' 
      ? '<span class="badge badge-yes">Rainy</span>' 
      : '<span class="badge badge-no">Clear</span>';

    html += `
      <tr>
        <td>#${row.order_id}</td>
        <td>${row.user_id}</td>
        <td>${row.city}</td>
        <td>${row.age}</td>
        <td>${row.cuisine}</td>
        <td>${row.meal_type}</td>
        <td style="font-weight: 500;">₹${row.order_value}</td>
        <td>
          <span class="rating-stars" title="${rating} out of 5 stars">${starsHtml}</span>
        </td>
        <td>${row.mood}</td>
        <td>${weatherBadge}</td>
      </tr>
    `;
  }
  tableBody.innerHTML = html;

  // Update showing info
  paginationInfo.textContent = `Showing ${(startIdx + 1).toLocaleString()} to ${endIdx.toLocaleString()} of ${filteredCount.toLocaleString()} entries`;

  // Render pagination buttons
  let btnHtml = '';
  
  // Previous button
  btnHtml += `<button class="btn-page" ${p.currentPage === 1 ? 'disabled' : ''} onclick="changePage(${p.currentPage - 1})"><i data-lucide="chevron-left" style="width: 16px; height: 16px;"></i></button>`;
  
  // Page number calculations (sliding window)
  const maxButtons = 5;
  let startPage = Math.max(1, p.currentPage - Math.floor(maxButtons / 2));
  let endPage = startPage + maxButtons - 1;
  
  if (endPage > totalPages) {
    endPage = totalPages;
    startPage = Math.max(1, endPage - maxButtons + 1);
  }
  
  for (let page = startPage; page <= endPage; page++) {
    btnHtml += `<button class="btn-page ${page === p.currentPage ? 'active' : ''}" onclick="changePage(${page})">${page}</button>`;
  }
  
  // Next button
  btnHtml += `<button class="btn-page" ${p.currentPage === totalPages ? 'disabled' : ''} onclick="changePage(${p.currentPage + 1})"><i data-lucide="chevron-right" style="width: 16px; height: 16px;"></i></button>`;
  
  paginationControls.innerHTML = btnHtml;
  
  // Initialize Lucide icons on newly created pagination buttons
  lucide.createIcons();
}

// Global page changer function invoked by buttons
window.changePage = function(pageNumber) {
  appState.pagination.currentPage = pageNumber;
  updateTable();
};
