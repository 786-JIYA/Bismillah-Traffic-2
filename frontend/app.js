// ============================================================
// AI JUNCTION OPTIMIZATION SYSTEM - FINAL app.js
// Bismillah Hir-Rahman Nir-Raheem
// ============================================================

console.clear();

console.log("🚦 AI Junction Optimization System Started");

// ============================================================
// SOCKET CONNECTION
// ============================================================


const socket = io("https://bismillah-traffic-2.onrender.com", {
    transports: ["websocket", "polling"],
    secure: true
});

// ============================================================
// CHART.JS
// ============================================================

const ctx = document.getElementById("trafficChart");

const trafficChart = new Chart(ctx, {
    type: "bar",
    data: {
        labels: ["North", "South", "East", "West"],
        datasets: [{
            label: "Vehicles",
            data: [0, 0, 0, 0],
            backgroundColor: ["#ef4444", "#3b82f6", "#22c55e", "#f59e0b"],
            borderRadius: 10
        }]
    },
    options: {
        responsive: true,
        animation: true,
        scales: {
            y: {
                beginAtZero: true,
                suggestedMax: 100
            }
        }
    }
});

// ============================================================
// BUTTON ACTIONS
// ============================================================

async function triggerEmergency(lane) {
    await fetch("https://bismillah-traffic-2.onrender.com/api/emergency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lane })
    });
}

async function clearEmergency() {
    await fetch("https://bismillah-traffic-2.onrender.com/api/clear-emergency", {
        method: "POST"
    });
}

async function toggleMode() {
    const res = await fetch("https://bismillah-traffic-2.onrender.com/api/toggle-mode", {
        method: "POST"
    });
    console.log(await res.json());
}

// ============================================================
// VIDEO FEED
// ============================================================

setInterval(() => {
    const img = document.getElementById("traffic-feed");
    if (img) {
        img.src =
            "https://bismillah-traffic-2.onrender.com/latest.jpg?t=" + Date.now();
    }
}, 1000);

// ============================================================
// ALERT SYSTEM
// ============================================================

function addAlert(type, message) {
    const alertBox = document.getElementById("live-alerts");
    if (!alertBox) return;

    const div = document.createElement("div");
    div.className = `alert ${type}`;
    div.innerText = message;

    alertBox.prepend(div);

    setTimeout(() => div.remove(), 5000);
}

// ============================================================
// DENSITY LABEL
// ============================================================

function getDensityLabel(count) {
    if (count < 20) return "LOW";
    if (count < 40) return "MEDIUM";
    if (count < 60) return "HIGH";
    return "CRITICAL";
}

// ============================================================
// EMERGENCY BUTTON (VIOLATION TRIGGER)
// ============================================================

async function sendViolation() {
    try {
        const res = await fetch(
            "https://bismillah-traffic-2.onrender.com/api/manual-violation-button",
            { method: "POST" }
        );

        const data = await res.json();
        console.log("[VIOLATION BUTTON]", data);

        addAlert("danger", "🚨 Violation request sent");

    } catch (err) {
        console.error(err);
        addAlert("danger", "Failed to send violation");
    }
}

// ============================================================
// SOCKET MAIN UPDATE
// ============================================================

socket.on("traffic-update", (data) => {

    // ---------------- SIGNALS ----------------
    for (const lane in data.signals) {
        document.querySelectorAll(`.${lane} .red, .${lane} .yellow, .${lane} .green`)
            .forEach(el => el.classList.remove("active"));

        const active = document.querySelector(`.${lane} .${data.signals[lane]}`);
        if (active) active.classList.add("active");
    }

    // ---------------- COUNTS ----------------
    const c = data.counts;

    document.getElementById("north-count").innerText = c.north;
    document.getElementById("south-count").innerText = c.south;
    document.getElementById("east-count").innerText = c.east;
    document.getElementById("west-count").innerText = c.west;

    // ---------------- DENSITY ----------------
    ["north", "south", "east", "west"].forEach(lane => {
        const el = document.getElementById(`${lane}-density`);
        if (el) {
            const label = getDensityLabel(c[lane]);
            el.innerText = label;
            el.className = label.toLowerCase();
        }
    });

    // ---------------- TIMINGS ----------------
    document.getElementById("north-time").innerText = data.timings.north + "s";
    document.getElementById("south-time").innerText = data.timings.south + "s";
    document.getElementById("east-time").innerText = data.timings.east + "s";
    document.getElementById("west-time").innerText = data.timings.west + "s";

    // ---------------- TIMER ----------------
    const activeLane = data.activeLane;
    const time = data.timings[activeLane];

    document.getElementById("timer-text").innerText = time + "s";

    const ring = document.getElementById("timer-ring");
    if (ring) {
        const deg = (time / 90) * 360;
        ring.style.background = `conic-gradient(lime ${deg}deg, #1e293b 0deg)`;
    }

    // ---------------- CHART ----------------
    trafficChart.data.datasets[0].data = [
        c.north, c.south, c.east, c.west
    ];
    trafficChart.update();

    // ---------------- EMERGENCY ----------------
    const banner = document.getElementById("emergency-banner");

    if (data.emergency.active) {
        banner.style.display = "block";
        banner.innerText = `🚑 EMERGENCY ACTIVE: ${data.emergency.lane.toUpperCase()}`;
    } else {
        banner.style.display = "none";
    }

    // ---------------- CONGESTION ----------------
    const congestion = document.getElementById("congestion-banner");

    let maxLane = "north";
    let max = 0;

    for (const l in c) {
        if (c[l] > max) {
            max = c[l];
            maxLane = l;
        }
    }

    if (max > 60) {
        congestion.style.display = "block";
        congestion.innerText = `⚠️ HIGH CONGESTION ON ${maxLane.toUpperCase()} LANE`;
    } else {
        congestion.style.display = "none";
    }
});

// ============================================================
// VIOLATION SYSTEM (FINAL FIXED)
// ============================================================

let violationTotal = 0;

// LIVE
socket.on("violation", (v) => handleViolation(v, true));

// HISTORY
socket.on("violationHistory", (list) => {
    list.forEach(v => handleViolation(v, false));
});

function handleViolation(v, isNew) {

    const grid = document.getElementById("violation-grid");
    if (!grid) return;

    const empty = document.getElementById("violation-empty");
    if (empty) empty.remove();

    violationTotal++;

    const badge = document.getElementById("violation-count");
    if (badge) {
        badge.textContent = `${violationTotal} violation${violationTotal > 1 ? "s" : ""}`;
    }

    const card = document.createElement("div");
    card.className = "violation-card";

    const imageUrl =
        `https://bismillah-traffic-2.onrender.com/violations/${v.image}`;

    card.innerHTML = `
        <img 
            src="${imageUrl}" 
            alt="Violation"
            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
        />

        <div class="violation-no-img" style="display:none; height:130px; align-items:center; justify-content:center; background:#1a0a0a; color:#ff3355;">
            📷 SNAPSHOT UNAVAILABLE
        </div>

        <div class="violation-badge">VIOLATION</div>

        <div class="violation-info">
            <div>Lane: ${v.lane.toUpperCase()}</div>
            <div>Vehicle: ${v.vehicle}</div>
            <div>Time: ${v.timestamp}</div>
        </div>
    `;

    if (isNew) {
        grid.insertBefore(card, grid.firstChild);
    } else {
        grid.appendChild(card);
    }

    while (grid.children.length > 20) {
        grid.removeChild(grid.lastChild);
    }
}

// ============================================================
// CONNECTION STATUS
// ============================================================

socket.on("connect", () => {
    console.log("Connected:", socket.id);
    addAlert("success", "Connected to backend");
});



socket.on("disconnect", () => {
    addAlert("danger", "Disconnected from backend");
});