// ============================================================
// AI JUNCTION OPTIMIZATION SYSTEM - FINAL app.js
// Bismillah Hir-Rahman Nir-Raheem
// ============================================================

console.clear();

console.log(
    "🚦 AI Junction Optimization System Started"
);

// ============================================================
// SOCKET CONNECTION
// ============================================================

const socket =
    io("http://localhost:5000");

// ============================================================
// CHART.JS
// ============================================================

const ctx =
    document.getElementById(
        "trafficChart"
    );

const trafficChart =
    new Chart(ctx, {

        type: "bar",

        data: {

            labels: [
                "North",
                "South",
                "East",
                "West"
            ],

            datasets: [

                {
                    label: "Vehicles",

                    data: [0, 0, 0, 0],

                    backgroundColor: [
                        "#ef4444",
                        "#3b82f6",
                        "#22c55e",
                        "#f59e0b"
                    ],

                    borderRadius: 10
                }
            ]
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
// EMERGENCY
// ============================================================

async function triggerEmergency(lane) {

    await fetch(
        "http://localhost:5000/api/emergency",
        {
            method: "POST",

            headers: {
                "Content-Type":
                    "application/json"
            },

            body: JSON.stringify({
                lane
            })
        }
    );
}

async function sendViolation() {
    try {
        const res = await fetch("http://localhost:5000/api/manual-violation-button", {
            method: "POST"
        });

        const data = await res.json();
        console.log(data);

        alert("Violation request sent 🚨");

    } catch (err) {
        console.log(err);
    }
}

async function clearEmergency() {

    await fetch(
        "http://localhost:5000/api/clear-emergency",
        {
            method: "POST"
        }
    );
}

async function toggleMode() {

    const response =
        await fetch(
            "http://localhost:5000/api/toggle-mode",
            {
                method: "POST"
            }
        );

    const data =
        await response.json();

    console.log(data);
}

// ============================================================
// DENSITY LABEL
// ============================================================

function getDensityLabel(count) {

    if (count < 20)
        return "LOW";

    if (count < 40)
        return "MEDIUM";

    if (count < 60)
        return "HIGH";

    return "CRITICAL";
}

// ============================================================
// ALERT SYSTEM
// ============================================================

function addAlert(type, message) {

    const alertBox =
        document.getElementById(
            "live-alerts"
        );

    if (!alertBox)
        return;

    const div =
        document.createElement("div");

    div.className =
        `alert ${type}`;

    div.innerText =
        message;

    alertBox.prepend(div);

    setTimeout(() => {

        div.remove();

    }, 5000);
}

// ============================================================
// VIDEO FEED
// ============================================================

let videoInterval =
    setInterval(() => {

        const img =
            document.getElementById(
                "traffic-feed"
            );

        if (img) {

            img.src =
                "http://localhost:5000/latest.jpg?t="
                + Date.now();
        }

    }, 1000);

// ============================================================
// SOCKET UPDATE
// ============================================================

socket.on(
    "traffic-update",
    (data) => {

        console.log(data);

        // ====================================================
        // SIGNALS
        // ====================================================

        for (const lane in data.signals) {

            const red =
                document.querySelector(
                    `.${lane} .red`
                );

            const yellow =
                document.querySelector(
                    `.${lane} .yellow`
                );

            const green =
                document.querySelector(
                    `.${lane} .green`
                );

            if (red)
                red.classList.remove("active");

            if (yellow)
                yellow.classList.remove("active");

            if (green)
                green.classList.remove("active");

            const activeSignal =
                document.querySelector(
                    `.${lane} .${data.signals[lane]}`
                );

            if (activeSignal) {

                activeSignal.classList.add(
                    "active"
                );
            }
        }

        // ====================================================
        // COUNTS
        // ====================================================

        const counts =
            data.counts;

        // North
        document.getElementById(
            "north-count"
        ).innerText =
            counts.north;

        // South
        document.getElementById(
            "south-count"
        ).innerText =
            counts.south;

        // East
        document.getElementById(
            "east-count"
        ).innerText =
            counts.east;

        // West
        document.getElementById(
            "west-count"
        ).innerText =
            counts.west;

        // ====================================================
        // DENSITY
        // ====================================================

        const northDensity =
            document.getElementById(
                "north-density"
            );

        const southDensity =
            document.getElementById(
                "south-density"
            );

        const eastDensity =
            document.getElementById(
                "east-density"
            );

        const westDensity =
            document.getElementById(
                "west-density"
            );

        const northLabel =
            getDensityLabel(
                counts.north
            );

        const southLabel =
            getDensityLabel(
                counts.south
            );

        const eastLabel =
            getDensityLabel(
                counts.east
            );

        const westLabel =
            getDensityLabel(
                counts.west
            );

        northDensity.innerText =
            northLabel;

        southDensity.innerText =
            southLabel;

        eastDensity.innerText =
            eastLabel;

        westDensity.innerText =
            westLabel;

        northDensity.className =
            northLabel.toLowerCase();

        southDensity.className =
            southLabel.toLowerCase();

        eastDensity.className =
            eastLabel.toLowerCase();

        westDensity.className =
            westLabel.toLowerCase();

        // ====================================================
        // TIMINGS
        // ====================================================

        document.getElementById(
            "north-time"
        ).innerText =
            data.timings.north + "s";

        document.getElementById(
            "south-time"
        ).innerText =
            data.timings.south + "s";

        document.getElementById(
            "east-time"
        ).innerText =
            data.timings.east + "s";

        document.getElementById(
            "west-time"
        ).innerText =
            data.timings.west + "s";

        // ====================================================
        // TIMER RING
        // ====================================================

        const activeLane =
            data.activeLane;

        const time =
            data.timings[
            activeLane
            ];

        const timerText =
            document.getElementById(
                "timer-text"
            );

        const timerRing =
            document.getElementById(
                "timer-ring"
            );

        if (timerText) {

            timerText.innerText =
                time + "s";
        }

        if (timerRing) {

            const degrees =
                (time / 90) * 360;

            timerRing.style.background =
                `conic-gradient(
                    lime ${degrees}deg,
                    #1e293b 0deg
                )`;
        }

        // ====================================================
        // CHART UPDATE
        // ====================================================

        trafficChart.data
            .datasets[0]
            .data = [

                counts.north,
                counts.south,
                counts.east,
                counts.west
            ];

        trafficChart.update();

        // ====================================================
        // STATISTICS PANEL
        // ====================================================

        const totalVehicles =

            counts.north +
            counts.south +
            counts.east +
            counts.west;

        document.getElementById(
            "total-vehicles"
        ).innerText =
            totalVehicles;

        // Average wait
        const avgWait =
            Math.round(

                (
                    data.timings.north +
                    data.timings.south +
                    data.timings.east +
                    data.timings.west
                ) / 4
            );

        document.getElementById(
            "avg-wait"
        ).innerText =
            avgWait + "s";

        // Efficiency
        const efficiency =
            Math.min(

                100,

                Math.round(
                    100 -
                    (
                        avgWait / 90
                    ) * 100
                )
            );

        document.getElementById(
            "efficiency"
        ).innerText =
            efficiency + "%";

        // ====================================================
        // EMERGENCY ALERT
        // ====================================================

        const emergencyBanner =
            document.getElementById(
                "emergency-banner"
            );

        if (
            data.emergency.active
        ) {

            emergencyBanner.style.display =
                "block";

            emergencyBanner.innerText =
                `🚑 EMERGENCY ACTIVE: ${data.emergency.lane.toUpperCase()}`;

        } else {

            emergencyBanner.style.display =
                "none";
        }

        // ====================================================
        // CONGESTION ALERT
        // ====================================================

        const congestionBanner =
            document.getElementById(
                "congestion-banner"
            );

        let maxLane = null;

        let maxCount = 0;

        for (const lane in counts) {

            if (
                counts[lane] > maxCount
            ) {

                maxCount =
                    counts[lane];

                maxLane =
                    lane;
            }
        }

        if (maxCount > 60) {

            congestionBanner.style.display =
                "block";

            congestionBanner.innerText =
                `⚠️ HIGH CONGESTION ON ${maxLane.toUpperCase()} LANE`;

        } else {

            congestionBanner.style.display =
                "none";
        }
    }
);

// ============================================================
// BISMILLAH HIR-RAHMAN NIR-RAHEEM
// ADD THIS TO YOUR app.js — Violation Display on Frontend
// ============================================================

// ── STEP 1: Listen for violations from backend via Socket.IO ──
// (Socket.IO is already connected in your app.js — just add this listener)

socket.on('violation', (v) => {
    showViolationCard(v);
    flashViolationAlert(v);
});

// Also load existing violations when page first opens
socket.on('violationHistory', (violations) => {
    violations.forEach(v => showViolationCard(v));
});

// ── STEP 2: Show violation card in the grid ──

let violationTotal = 0;

function showViolationCard(v) {

    // Remove "no violations" empty message
    const empty = document.getElementById('violation-empty');
    if (empty) empty.remove();

    violationTotal++;
    const badge = document.getElementById('violation-count');
    if (badge) badge.textContent = `${violationTotal} violation${violationTotal > 1 ? 's' : ''}`;

    const grid = document.getElementById('violation-grid');
    if (!grid) return;

    const card = document.createElement('div');
    card.className = 'violation-card';
    card.innerHTML = `
        <img
            src="http://localhost:5000/violations/${v.image}"s
            alt="Violation"
            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
        />
        <div class="violation-no-img" style="display:none; height:130px; align-items:center; justify-content:center; background:#1a0a0a; color:#ff3355; font-size:12px; letter-spacing:1px;">
            📷 SNAPSHOT UNAVAILABLE
        </div>
        <div class="violation-badge">VIOLATION</div>
        <div class="violation-info">
            <div class="violation-lane">Lane: ${v.lane.toUpperCase()}</div>
            <div class="violation-vehicle">${v.vehicle}</div>
            <div class="violation-time">${v.timestamp}</div>
        </div>
    `;

    // New violations appear first
    grid.insertBefore(card, grid.firstChild);

    // Max 20 cards
    while (grid.children.length > 20) grid.removeChild(grid.lastChild);
}

// ── STEP 3: Flash alert when violation happens ──

function flashViolationAlert(v) {
    // Update emergency banner
    const banner = document.getElementById('emergency-banner');
    if (banner) {
        banner.style.display = 'block';
        banner.textContent   = `🚨 RED LIGHT VIOLATION — Lane: ${v.lane.toUpperCase()} | Vehicle: ${v.vehicle} | ${v.timestamp}`;
        setTimeout(() => banner.style.display = 'none', 5000);
    }

    // Flash page border red
    document.body.style.outline = '4px solid red';
    setTimeout(() => document.body.style.outline = 'none', 1000);
}

// ── STEP 4: Manual violation button ──
// This is already correct in your code — just make sure it calls the right endpoint:

async function sendViolation() {
    try {
        const res  = await fetch("http://localhost:5000/api/manual-violation-button", {
            method: "POST"
        });
        const data = await res.json();
        console.log("[VIOLATION BUTTON]", data);

        // Optional: show brief feedback
        const btn = document.querySelector('.clear-btn');   // or your button
        if (btn) {
            const original = btn.textContent;
            btn.textContent  = '✓ Sent!';
            btn.style.background = 'red';
            btn.style.color      = 'white';
            setTimeout(() => {
                btn.textContent      = original;
                btn.style.background = '';
                btn.style.color      = '';
            }, 1500);
        }

    } catch (err) {
        console.error("[VIOLATION BUTTON] Error:", err);
    }
}


// ============================================================
// VIOLATION SYSTEM
// ============================================================

//let violationTotal = 0;

// ============================================================
// LOAD OLD VIOLATIONS
// ============================================================

// socket.on(
//     "violationHistory",
//     (violations) => {

//         violationTotal =
//             violations.length;

//         document.getElementById(
//             "violation-count"
//         ).textContent =

//             violationTotal +

//             (
//                 violationTotal === 1
//                     ? " violation"
//                     : " violations"
//             );

//         violations.forEach(v => {

//             addViolationCard(
//                 v,
//                 false
//             );
//         });
//     }
// );

// // ============================================================
// // LIVE VIOLATION
// // ============================================================

// socket.on(
//     "violation",
//     (v) => {

//         violationTotal++;

//         document.getElementById(
//             "violation-count"
//         ).textContent =

//             violationTotal +

//             (
//                 violationTotal === 1
//                     ? " violation"
//                     : " violations"
//             );

//         addViolationCard(
//             v,
//             true
//         );

//         addAlert(
//             "danger",
//             `🚨 ${v.vehicle} crossed red light on ${v.lane.toUpperCase()}`
//         );

//         // Flash border
//         document.body.style.outline =
//             "4px solid red";

//         setTimeout(() => {

//             document.body.style.outline =
//                 "none";

//         }, 800);
//     }
// );

// ============================================================
// CREATE VIOLATION CARD
// ============================================================

// function addViolationCard(
//     v,
//     isNew
// ) {

//     const empty =
//         document.getElementById(
//             "violation-empty"
//         );

//     if (empty)
//         empty.remove();

//     const grid =
//         document.getElementById(
//             "violation-grid"
//         );

//     if (!grid)
//         return;

//     const card =
//         document.createElement(
//             "div"
//         );

//     card.className =
//         "violation-card";

//     card.innerHTML = `

//         <img
//             src="${v.imageUrl}"

//             onerror="
//                 this.src=
//                 'data:image/svg+xml,
//                 <svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22130%22>
//                 <rect width=%22200%22 height=%22130%22 fill=%22%23111d2e%22/>
//                 <text x=%2250%25%22 y=%2250%25%22 fill=%22%23ff3355%22 text-anchor=%22middle%22 dominant-baseline=%22middle%22 font-size=%2212%22>
//                 Snapshot
//                 </text>
//                 </svg>'
//             "

//             alt="Violation snapshot"
//         />

//         <div class="violation-badge">
//             VIOLATION
//         </div>

//         <div class="violation-info">

//             <div class="violation-lane">
//                 Lane:
//                 ${v.lane.toUpperCase()}
//             </div>

//             <div class="violation-vehicle">
//                 ${v.vehicle}
//             </div>

//             <div class="violation-time">
//                 ${v.timestamp}
//             </div>

//         </div>
//     `;

//     // New on top
//     if (isNew) {

//         grid.insertBefore(
//             card,
//             grid.firstChild
//         );

//     } else {

//         grid.appendChild(card);
//     }

//     // Max 20 cards
//     while (
//         grid.children.length > 20
//     ) {

//         grid.removeChild(
//             grid.lastChild
//         );
//     }
// }

// ============================================================
// SOCKET CONNECTION STATUS
// ============================================================

socket.on(
    "connect",
    () => {

        console.log(
            "✅ Connected:",
            socket.id
        );

        addAlert(
            "success",
            "Connected to backend"
        );
    }
);

socket.on(
    "disconnect",
    () => {

        console.log(
            "❌ Disconnected"
        );

        addAlert(
            "danger",
            "Disconnected from backend"
        );
    }
);