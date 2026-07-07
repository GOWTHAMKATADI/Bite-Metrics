# BiteMetrics | Interactive Food Ordering Behavior Dashboard

BiteMetrics is a premium, client-side single-page dashboard designed to analyze and explore consumer behaviors, ordering demographics, and external impacts on food ordering habits. It parses and visualizes over 50,000 order logs in real-time, providing high performance, responsiveness, and premium aesthetics.

## Key Features

1. **KPI Scorecard Grid**:
   - **Total Orders**: Count of orders currently matching filter settings.
   - **AOV (Average Order Value)**: Average ticket size spent per order.
   - **Average Delivery Fee**: Cost of delivery compared across conditions.
   - **Average Customer Rating**: Out of 5.0 stars, illustrating consumer satisfaction.
   - **Repeat Customers %**: Percentage of matching orders placed by returning customers.

2. **Interactive Visualizations (ApexCharts)**:
   - **Cuisine Demand Analysis**: A dual-axis mixed chart showing order volume (columns) and average order expenditure (line) for Biryani, Chinese, Desserts, Fast Food, North Indian, and South Indian cuisines.
   - **City Market Penetration**: A responsive donut chart displaying order distributions in Metro hubs (Bangalore, Chandigarh, Delhi, Hyderabad, Mumbai, and Pune).
   - **Mood & Hunger Correlation**: Stacked bar charts connecting a user's psychological mood (Stressed, Lazy, Happy, Celebrating) to their level of hunger (Low, Medium, High).
   - **Weather Impacts Comparison**: A grouped bar chart tracking Clear vs. Rainy weather against order size and delivery fee averages.
   - **Dining Companion Ratings**: A horizontal rating analysis tracking who the customer dined with (Alone, Partner, Friends, Family) vs. average ratings.

3. **Advanced Controls & Filters**:
   - Filter by City (select dropdown).
   - Filter by Cuisine (multi-select check groups).
   - Day Type (All, Weekday, Weekend radio toggle).
   - Weather Conditions (All, Clear, Rainy weather radio toggle).
   - Promotions (Discounted vs. Non-discounted).
   - Age slider (filters customers below select max ages up to 60).
   - Real-time global Reset filters button.

4. **Raw Order Records Explorer**:
   - Search box mapping Order ID and User ID.
   - Paginated grid table showing itemized rows (Order ID, User, Location, Age, Cuisine, Meal Type, Price, Stars, Mood, Weather).
   - Custom rating star visualization and status badges.

5. **Premium UI/UX Features**:
   - **Dark & Light Mode Switcher**: Smooth variables transition keeping graphs visible.
   - **Loading State Screen**: Shimmer overlay to manage initial parsing state (processes 50,000 items in milliseconds).
   - **Glassmorphism Aesthetic**: Elegant gradients and borders layout.

---

## File Architecture

- **[index.html](index.html)**: Declares layout, inputs, charts grid, and external packages via CDN (PapaParse, ApexCharts, Lucide Icons).
- **[style.css](style.css)**: Holds styling tokens (Variables), layout grids, response queries, loading states, and dark/light variables.
- **[app.js](app.js)**: Runs fetching logic, parsing computations, statistics collections, chart theme syncs, table pagination, and filters operations.
- **[food_ordering_behavior_dataset.csv](food_ordering_behavior_dataset.csv)**: Local database containing 50,002 rows of behavioral metrics.

---

## How to Run Locally

Since the dashboard fetches the local dataset CSV dynamically using JavaScript `fetch()`, web browsers will block the load due to CORS policies if you open `index.html` directly via the `file://` protocol. 

To run the application, you must serve it using a local development server. Here are the simplest methods:

### Method 1: Using Python (Pre-installed on most systems)
Open a terminal in this directory and run:
```bash
python -m http-server 8000
```
Then open your browser and go to `http://localhost:8000`.

### Method 2: Using Node.js / npm
If you have Node.js installed, run:
```bash
npx http-server -p 8000
# or
npx serve
```
Then navigate to `http://localhost:8000` (or the port specified by the terminal).

### Method 3: VS Code Live Server Extension
If you are using Visual Studio Code:
1. Install the **Live Server** extension by Ritwick Dey.
2. Right-click on `index.html` in the file explorer.
3. Select **Open with Live Server**.
