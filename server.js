// ============================================================
// AI JUNCTION OPTIMIZATION SYSTEM - FINAL server.js
// Bismillah Hir-Rahman Nir-Raheem
// ============================================================

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");
const { spawn } = require("child_process");

const generateTrafficData = require("./simulation");
const calculateGreenTime = require("./signalLogic");

// =========================
// EXPRESS APP
// =========================

const app = express();

app.use(cors());
app.use(express.json());

// Serve frontend
app.use(express.static(path.join(__dirname, "public")));

// Serve violation images
app.use("/violations", express.static(path.join(__dirname, "public/violations")));

// =========================
// HTTP SERVER (MUST BE BEFORE SOCKET)
// =========================

const server = http.createServer(app);

// =========================
// SOCKET.IO (ONLY ONCE)
// =========================

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// =========================
// AI PROCESS (Python)
// =========================

const ai = spawn("python", ["../ai-module/detect.py"]);

ai.stdout.on("data", (data) => {
    console.log(`[AI] ${data.toString()}`);
});

ai.stderr.on("data", (data) => {
    console.error(`[AI ERROR] ${data.toString()}`);
});

// =========================
// CONSTANTS
// =========================

const laneOrder = ["north", "south", "east", "west"];
const BASE_TIME = 15;
const K = 0.8;

// =========================
// GLOBAL STATE
// =========================

let currentLaneIndex = 0;
let simulationMode = true;
let lastAIUpdate = Date.now();
let cycleTimeout = null;
let manualTrigger = false;

let currentState = {
    activeLane: "north",
    greenTime: 30,
    timer: 30,
    signalRed: false,
    counts: { north: 0, south: 0, east: 0, west: 0 },
    timings: { north: 15, south: 15, east: 15, west: 15 },
    signals: { north: "green", south: "red", east: "red", west: "red" },
    emergency: { active: false, lane: null },
    violations: []
};

// =========================
// HELPERS
// =========================

function emitTrafficUpdate() {
    io.emit("traffic-update", currentState);
}

function computeGreenTime(count) {
    return Math.min(90, Math.max(10, BASE_TIME + Math.round(K * count)));
}

// =========================
// ROUTES
// =========================

app.get("/", (req, res) => {
    res.send("🚦 Bismillah AI Traffic Backend Running");
});

// update counts from AI
app.post("/api/update-counts", (req, res) => {
    const counts = req.body;
    lastAIUpdate = Date.now();
    currentState.counts = counts;

    currentState.timings = {
        north: computeGreenTime(counts.north || 0),
        south: computeGreenTime(counts.south || 0),
        east: computeGreenTime(counts.east || 0),
        west: computeGreenTime(counts.west || 0),
    };

    emitTrafficUpdate();
    res.json({ success: true });
});

// violations
app.post("/api/violation", (req, res) => {
    const v = req.body;

    const violation = {
        ...v,
        id: Date.now(),
        imageUrl: `http://localhost:5000/violations/${v.image}`
    };

    currentState.violations.unshift(violation);
    io.emit("violation", violation);

    res.json({ ok: true });
});

// manual trigger
app.post("/api/manual-violation-button", (req, res) => {
    manualTrigger = true;
    res.json({ success: true });
});

app.get("/api/manual-violation-trigger", (req, res) => {
    res.json({ trigger: manualTrigger });
    manualTrigger = false;
});

// =========================
// TRAFFIC CYCLE
// =========================

function startTrafficCycle() {
    if (cycleTimeout) clearTimeout(cycleTimeout);
    runCycle();
}

function runCycle() {

    const lane = laneOrder[currentLaneIndex];
    currentState.activeLane = lane;

    const data = simulationMode ? generateTrafficData() : currentState.counts;
    currentState.counts = data;

    currentState.timings = {
        north: computeGreenTime(data.north),
        south: computeGreenTime(data.south),
        east: computeGreenTime(data.east),
        west: computeGreenTime(data.west),
    };

    for (const l of laneOrder) currentState.signals[l] = "red";
    currentState.signals[lane] = "green";

    const greenTime = currentState.timings[lane];
    currentState.greenTime = greenTime;
    currentState.timer = greenTime;

    emitTrafficUpdate();

    let t = greenTime;

    const interval = setInterval(() => {
        t--;
        currentState.timer = t;
        io.emit("timer", { lane, t });
        if (t <= 0) clearInterval(interval);
    }, 1000);

    cycleTimeout = setTimeout(() => {
        currentState.signals[lane] = "yellow";

        setTimeout(() => {
            currentLaneIndex = (currentLaneIndex + 1) % laneOrder.length;
            runCycle();
        }, 3000);

    }, greenTime * 1000);
}

// =========================
// SOCKET
// =========================

io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.emit("traffic-update", currentState);
    socket.emit("violationHistory", currentState.violations);
});

// =========================
// START SERVER
// =========================

startTrafficCycle();

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});