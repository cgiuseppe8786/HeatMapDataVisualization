// ============================================================
// ENDPOINT DATI
// ============================================================
const DATA_URL =
    "https://raw.githubusercontent.com/freeCodeCamp/ProjectReferenceData/master/global-temperature.json";

document.addEventListener("DOMContentLoaded", () => {
    // ==========================================================
    // 1) GESTIONE TEMA
    // ==========================================================
    const themeToggle = document.getElementById("theme-toggle");
    const body = document.body;

    const savedTheme = localStorage.getItem("theme");
    if (savedTheme) {
        body.dataset.theme = savedTheme;
        themeToggle.textContent = savedTheme === "dark" ? "☀️" : "🌙";
    } else {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        body.dataset.theme = prefersDark ? "dark" : "light";
        themeToggle.textContent = prefersDark ? "☀️" : "🌙";
    }

    function toggleTheme() {
        const isDark = body.dataset.theme === "dark";
        body.dataset.theme = isDark ? "light" : "dark";
        localStorage.setItem("theme", body.dataset.theme);
        themeToggle.textContent = isDark ? "🌙" : "☀️";
    }

    themeToggle.addEventListener("click", toggleTheme);
    themeToggle.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") toggleTheme();
    });

    // ==========================================================
    // 2) SETUP D3
    // ==========================================================
    const svg = d3.select("#chart");
    const width = 1100;
    const height = 520;

    svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("preserveAspectRatio", "xMidYMid meet");

    const margin = { top: 80, right: 40, bottom: 80, left: 90 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const tooltip = d3.select("#tooltip");

    const MONTHS = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
    ];

    // ----------------------------------------------------------
    // FETCH DATI
    // ----------------------------------------------------------
    d3.json(DATA_URL).then((json) => {
        const baseTemp = json.baseTemperature;
        const monthly = json.monthlyVariance;

        const years = monthly.map((d) => d.year);
        const yearMin = d3.min(years);
        const yearMax = d3.max(years);

        const xScale = d3
            .scaleBand()
            .domain(d3.range(yearMin, yearMax + 1))
            .range([0, innerWidth])
            .padding(0);

        const yScale = d3
            .scaleBand()
            .domain(d3.range(1, 13))
            .range([0, innerHeight])
            .padding(0);

        const temps = monthly.map((d) => baseTemp + d.variance);
        const tempMin = d3.min(temps);
        const tempMax = d3.max(temps);

        // almeno 4 colori
        const colorRange = [
            "#0f766e",
            "#14b8a6",
            "#bae6fd",
            "#fee2e2",
            "#f97316",
            "#dc2626",
        ];

        const colorScale = d3
            .scaleQuantize()
            .domain([tempMin, tempMax])
            .range(colorRange);

        // --------------------------------------------------------
        // ASSI
        // --------------------------------------------------------
        const xAxis = d3
            .axisBottom(xScale)
            .tickValues(
                d3.range(yearMin, yearMax + 1).filter((year) => year % 10 === 0)
            )
            .tickFormat(d3.format("d"));

        g.append("g")
            .attr("id", "x-axis")
            .attr("class", "axis")
            .attr("transform", `translate(0,${innerHeight})`)
            .call(xAxis);

        const yAxis = d3
            .axisLeft(yScale)
            .tickValues(d3.range(1, 13))
            .tickFormat((m) => MONTHS[m - 1]);

        g.append("g").attr("id", "y-axis").attr("class", "axis").call(yAxis);

        // --------------------------------------------------------
        // CELLE HEATMAP
        // --------------------------------------------------------
        g.selectAll(".cell")
            .data(monthly)
            .enter()
            .append("rect")
            .attr("class", "cell")
            .attr("data-month", (d) => d.month - 1) // FCC vuole 0-11
            .attr("data-year", (d) => d.year)
            .attr("data-temp", (d) => baseTemp + d.variance)
            .attr("x", (d) => xScale(d.year))
            .attr("y", (d) => yScale(d.month))
            .attr("width", xScale.bandwidth())
            .attr("height", yScale.bandwidth())
            .attr("fill", (d) => colorScale(baseTemp + d.variance))
            .on("mouseover", function (event, d) {
                const temp = baseTemp + d.variance;
                const container = document.getElementById("container");
                const box = container.getBoundingClientRect();
                const ttNode = tooltip.node();

                tooltip
                    .style("opacity", 1)
                    .attr("data-year", d.year)
                    .html(() => {
                        return `
              <strong>${d.year} – ${MONTHS[d.month - 1]}</strong>
              <br />
              Temp: ${temp.toFixed(3)}℃ 
              <br />
              Variance: ${d.variance.toFixed(3)}℃
            `;
                    });

                const ttBox = ttNode.getBoundingClientRect();
                let left = event.clientX - box.left + 15;
                let top = event.clientY - box.top - ttBox.height - 10;

                if (top < 0) {
                    top = event.clientY - box.top + 12;
                }

                const padding = 8;
                if (left < padding) left = padding;
                if (left + ttBox.width > box.width - padding) {
                    left = box.width - ttBox.width - padding;
                }

                tooltip.style("left", left + "px").style("top", top + "px");
            })
            .on("mousemove", function (event) {
                const container = document.getElementById("container");
                const box = container.getBoundingClientRect();
                const ttNode = tooltip.node();
                const ttBox = ttNode.getBoundingClientRect();
                let left = event.clientX - box.left + 15;
                let top = event.clientY - box.top - ttBox.height - 10;

                if (top < 0) {
                    top = event.clientY - box.top + 12;
                }

                const padding = 8;
                if (left < padding) left = padding;
                if (left + ttBox.width > box.width - padding) {
                    left = box.width - ttBox.width - padding;
                }

                tooltip.style("left", left + "px").style("top", top + "px");
            })
            .on("mouseout", function () {
                tooltip.style("opacity", 0);
            });

        // --------------------------------------------------------
        // LEGENDA
        // - uso gli stessi colori della scala
        // - rettangoli affiancati, spaziati e con testo centrato
        // --------------------------------------------------------
        // --------------------------------------------------------
        // LEGENDA RESPONSIVE
        // --------------------------------------------------------

        function drawLegend() {
            const legendContainer = d3.select("#legend");

            legendContainer.selectAll("*").remove();

            const containerWidth =
                document.getElementById("container").getBoundingClientRect().width;

            const legendHeight = 60;
            const legendRectSize = 30;
            const legendGap = 15;

            const legendSvg = legendContainer
                .append("svg")
                .attr("width", containerWidth)
                .attr("height", legendHeight);

            const legendGroup = legendSvg.append("g");

            const thresholds = colorScale.thresholds
                ? colorScale.thresholds()
                : d3.range(
                    tempMin,
                    tempMax,
                    (tempMax - tempMin) / colorRange.length
                );

            const itemWidth = legendRectSize + legendGap;
            const legendContentWidth =
                colorRange.length * itemWidth - legendGap;

            const offsetX = (containerWidth - legendContentWidth) / 2;

            // titolo
            legendGroup
                .append("text")
                .attr("x", containerWidth / 2)
                .attr("y", 12)
                .attr("fill", "currentColor")
                .attr("font-size", "11px")
                .attr("font-weight", "500")
                .attr("text-anchor", "middle")
                .text("Temperature (°C)");

            // rettangoli
            legendGroup
                .selectAll("rect")
                .data(colorRange)
                .enter()
                .append("rect")
                .attr("x", (d, i) => offsetX + i * itemWidth)
                .attr("y", 20)
                .attr("width", legendRectSize)
                .attr("height", 14)
                .attr("fill", (d) => d);

            // etichette
            legendGroup
                .selectAll("text.legend-label")
                .data(colorRange)
                .enter()
                .append("text")
                .attr("class", "legend-label")
                .attr("x", (d, i) => offsetX + i * itemWidth + legendRectSize / 2)
                .attr("y", 50)
                .attr("fill", "currentColor")
                .attr("font-size", "9px")
                .attr("text-anchor", "middle")
                .text((d, i) => {
                    const from = i === 0 ? tempMin : thresholds[i - 1];
                    const to = thresholds[i];
                    if (to) return `${from.toFixed(1)}–${to.toFixed(1)}`;
                    return `≥${from.toFixed(1)}`;
                });
        }
        drawLegend();

        window.addEventListener("resize", () => {
            drawLegend();
        });

    });
});
