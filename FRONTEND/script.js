document.addEventListener('DOMContentLoaded', function () {

    // ----------------------------
    // DOM Elements
    // ----------------------------
    const cropSelect = document.getElementById('crop-select');
    const districtSelect = document.getElementById('district-select');
    const predictBtn = document.getElementById('predict-btn');
    const resultsSection = document.getElementById('results-section');

    const cropNameElement = document.getElementById('crop-name');
    const districtNameElement = document.getElementById('district-name');
    const currentPriceElement = document.getElementById('current-price');
    const predictedPriceElement = document.getElementById('predicted-price');
    const trendIconElement = document.getElementById('trend-icon');
    const trendPercentageElement = document.getElementById('trend-percentage');
    const lastUpdatedElement = document.getElementById('last-updated');
    const recommendationText = document.getElementById('recommendation-text');
    const mandiBody = document.getElementById('mandi-body');
    const mandiError = document.getElementById('mandi-error');

    let trendChart = null;

    // ----------------------------
    // Fetch Mandi Prices
    // ----------------------------
    function fetchMandiPrices() {
        fetch("http://127.0.0.1:5000/api/mandi-prices")
            .then(response => response.json())
            .then(data => {
                mandiBody.innerHTML = '';
                if (data && data.length > 0) {
                    data.forEach(item => {
                        const row = `
                            <tr>
                                <td>${item.crop}</td>
                                <td>${item.mandi}</td>
                                <td>₹${item.min_price}</td>
                                <td>₹${item.max_price}</td>
                                <td>₹${item.modal_price}</td>
                            </tr>
                        `;
                        mandiBody.innerHTML += row;
                    });
                    mandiError.classList.add('hidden');
                } else {
                    mandiError.classList.remove('hidden');
                }
            })
            .catch(err => {
                console.error("Mandi API Error:", err);
                mandiError.classList.remove('hidden');
            });
    }

    // Initial fetch
    fetchMandiPrices();

    // Listen for language change
    document.addEventListener('languageChanged', (e) => {
        const lang = e.detail.language;
        // If results are visible, update dynamic parts
        if (!resultsSection.classList.contains('hidden')) {
            // Re-predict or just update dynamic texts from latest result
            // Let's assume the user wants the UI to update instantly
            fetch('translations.json')
                .then(r => r.json())
                .then(trans => {
                    // Update graph if it exists
                    if (trendChart && lastWeeklyTrend) {
                        updateTrendChart(lastWeeklyTrend);
                    }
                    
                    // Re-calculate recommendation in correct language locally
                    // Or we can just re-trigger predict if values are there
                    const crop = cropSelect.value;
                    const district = districtSelect.value;
                    if (crop && district) {
                        predictBtn.click(); // Re-trigger to get fresh data in correct lang
                    }
                });
        }
    });

    let lastWeeklyTrend = null;

    // ----------------------------
    // Initialize Chart
    // ----------------------------
    function updateTrendChart(weeklyData) {
        lastWeeklyTrend = weeklyData;
        const ctx = document.getElementById('trendChart').getContext('2d');
        const currentLang = localStorage.getItem('preferredLanguage') || 'en';
        const weekLabel = currentLang === 'mr' ? 'आठवडा' : 'Week';
        const priceLabel = currentLang === 'mr' ? 'किंमत (₹)' : 'Price (₹)';

        const labels = weeklyData.map(d => `${weekLabel} ${d.week}`);
        const prices = weeklyData.map(d => d.price);

        if (trendChart) {
            trendChart.destroy();
        }

        trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: priceLabel,
                    data: prices,
                    borderColor: '#4CAF50',
                    backgroundColor: 'rgba(76, 175, 80, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { beginAtZero: false }
                }
            }
        });
    }

    // ----------------------------
    // Predict Button Click
    // ----------------------------
    predictBtn.addEventListener('click', function () {

        const crop = cropSelect.value;
        const district = districtSelect.value;

        if (!crop || !district) {
            alert("Please select both crop and district");
            return;
        }

        // Call Flask backend
        const currentLang = localStorage.getItem('preferredLanguage') || 'en';
        fetch("http://127.0.0.1:5000/predict", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                crop: crop,
                district: district,
                lang: currentLang
            })
        })
        .then(response => response.json())
        .then(data => {

            // Handle backend error
            if (data.error) {
                cropNameElement.textContent = crop;
                districtNameElement.textContent = district;
                currentPriceElement.textContent = "—";
                predictedPriceElement.textContent = "No Data Available";
                trendPercentageElement.textContent = data.error;
                trendIconElement.innerHTML = "";
                lastUpdatedElement.textContent = new Date().toLocaleString();
                resultsSection.classList.remove('hidden');
                return;
            }

            const trend = data.trend;

            // Update UI with ML result
            cropNameElement.textContent = data.crop;
            districtNameElement.textContent = data.district;
            currentPriceElement.textContent = `₹${data.current_price}`;
            predictedPriceElement.textContent = `₹${data.predicted_price}`;
            trendPercentageElement.textContent = `${trend}%`;
            recommendationText.textContent = data.recommendation;

            trendIconElement.innerHTML =
                trend >= 0
                    ? '<i class="fas fa-arrow-up"></i>'
                    : '<i class="fas fa-arrow-down"></i>';

            trendIconElement.style.color = trend >= 0 ? '#4CAF50' : '#f44336';
            trendPercentageElement.style.color = trend >= 0 ? '#4CAF50' : '#f44336';

            lastUpdatedElement.textContent = new Date().toLocaleString();
            resultsSection.classList.remove('hidden');

            // Update Graph
            if (data.weekly_trend) {
                updateTrendChart(data.weekly_trend);
            }

            // Save prices for fake real-time updates
            lastCurrentPrice = data.current_price;
            lastPredictedPrice = data.predicted_price;

            // Start fake real-time simulation
            startFakeRealtime();
        })
        .catch(error => {
            console.error("Error:", error);
            alert("Backend not responding. Make sure Flask is running.");
        });
    });

    // ----------------------------
    // Fake Real-Time Update Function
    // ----------------------------
    function startFakeRealtime() {

        // Clear previous interval if any
        if (refreshInterval) {
            clearInterval(refreshInterval);
        }

        refreshInterval = setInterval(() => {

            // Small random fluctuation ±1.5%
            const changeFactor = 1 + (Math.random() * 0.03 - 0.015);

            lastCurrentPrice = Math.round(lastCurrentPrice * changeFactor);
            lastPredictedPrice = Math.round(lastPredictedPrice * changeFactor);

            const trend =
                ((lastPredictedPrice - lastCurrentPrice) / lastCurrentPrice * 100)
                .toFixed(2);

            // Update UI
            currentPriceElement.textContent = `₹${lastCurrentPrice}`;
            predictedPriceElement.textContent = `₹${lastPredictedPrice}`;
            trendPercentageElement.textContent = `${trend}%`;

            trendIconElement.innerHTML =
                trend >= 0
                    ? '<i class="fas fa-arrow-up"></i>'
                    : '<i class="fas fa-arrow-down"></i>';

            trendIconElement.style.color = trend >= 0 ? '#4CAF50' : '#f44336';
            trendPercentageElement.style.color = trend >= 0 ? '#4CAF50' : '#f44336';

            lastUpdatedElement.textContent =
                "Auto-updated at " + new Date().toLocaleTimeString();

        }, 30000); // ⏱️ every 30 seconds
    }
});
