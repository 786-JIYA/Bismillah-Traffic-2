from ultralytics import YOLO
import cv2
import requests
import os
import time

# Load YOLO model
model = YOLO("yolov8n.pt")

# Open traffic video
video_path = "videos/traffic-video-7.mp4"
cap = cv2.VideoCapture(video_path)

# Stop line position
STOP_LINE_Y = 400

# Allowed vehicle classes
allowed_classes = ["car", "truck", "bus", "motorcycle"]

# Simulated signal state
signal_is_red = True

# ============================================================
# VIOLATION BUTTON CONTROL
# ============================================================

last_button_time = 0
BUTTON_COOLDOWN = 2

def check_violation_button():
    try:
        r = requests.get(
            "http://localhost:5000/api/manual-violation-trigger",
            timeout=0.3
        )
        return r.json().get("trigger", False)
    except:
        return False

# ROI Helper Function
def inside_roi(x, y, roi):

    x1, y1, x2, y2 = roi

    return x1 <= x <= x2 and y1 <= y <= y2


while True:

    # Read frame
    ret, frame = cap.read()

    if not ret:
        break

    height, width, _ = frame.shape

    # =========================
    # MANUAL ROI DEFINITIONS
    # =========================

    north_roi = (260, 0, 540, 230)
    south_roi = (220, 330, 560, 640)
    west_roi = (0, 230, 260, 500)
    east_roi = (540, 230, 960, 500)

    # =========================
    # COUNTERS
    # =========================

    counts = {
        "north": 0,
        "south": 0,
        "east": 0,
        "west": 0
    }

    # =========================
    # DRAW STOP LINE
    # =========================

    cv2.line(
        frame,
        (0, STOP_LINE_Y),
        (width, STOP_LINE_Y),
        (0, 0, 255),
        3
    )

    # =========================
    # DRAW ROI BOXES
    # =========================

    cv2.rectangle(frame, (north_roi[0], north_roi[1]),
                (north_roi[2], north_roi[3]),
                (255,255,0), 2)

    cv2.rectangle(frame, (south_roi[0], south_roi[1]),
                (south_roi[2], south_roi[3]),
                (255,255,0), 2)

    cv2.rectangle(frame, (west_roi[0], west_roi[1]),
                (west_roi[2], west_roi[3]),
                (255,255,0), 2)

    cv2.rectangle(frame, (east_roi[0], east_roi[1]),
                (east_roi[2], east_roi[3]),
                (255,255,0), 2)

    # =========================
    # ROI LABELS
    # =========================

    cv2.putText(frame, "NORTH", (280, 30),
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 0), 2)

    cv2.putText(frame, "SOUTH", (280, 380),
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 0), 2)

    cv2.putText(frame, "WEST", (20, 250),
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 0), 2)

    cv2.putText(frame, "EAST", (500, 250),
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 0), 2)

    # =========================
    # YOLO DETECTION
    # =========================

    results = model(frame)

    for box in results[0].boxes:

        cls_id = int(box.cls[0])
        class_name = model.names[cls_id]

        if class_name in allowed_classes:

            x1, y1, x2, y2 = map(int, box.xyxy[0])

            center_x = int((x1 + x2) / 2)
            center_y = int((y1 + y2) / 2)

            if inside_roi(center_x, center_y, north_roi):
                counts["north"] += 1

            elif inside_roi(center_x, center_y, south_roi):
                counts["south"] += 1

            elif inside_roi(center_x, center_y, west_roi):
                counts["west"] += 1

            elif inside_roi(center_x, center_y, east_roi):
                counts["east"] += 1

            cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)

            cv2.putText(frame, class_name,
                        (x1, y1 - 10),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.5,
                        (0, 255, 0),
                        2)

            cv2.circle(frame, (center_x, center_y), 5, (255, 0, 0), -1)

    # ============================================================
    # 🚨 MANUAL VIOLATION BUTTON (ONLY CHANGE HERE)
    # ============================================================

    if check_violation_button():

        now = time.time()

        if now - last_button_time > BUTTON_COOLDOWN:

            cv2.putText(
                frame,
                "MANUAL VIOLATION CAPTURED",
                (50, 50),
                cv2.FONT_HERSHEY_SIMPLEX,
                1,
                (0, 0, 255),
                3
            )

            ts = time.strftime("%Y%m%d_%H%M%S")
            filename = f"manual_violation_{ts}.jpg"

            cv2.imwrite(
                f"../backend/public/violations/{filename}",
                frame
            )

            print(f"[BUTTON] Saved → {filename}")

            try:
                requests.post(
                    "http://localhost:5000/api/violation",
                    json={
                        "lane": "manual",
                        "vehicle": "button",
                        "timestamp": time.strftime("%H:%M:%S"),
                        "image": filename
                    }
                )
            except:
                pass

            last_button_time = now

    # =========================
    # DISPLAY COUNTS
    # =========================

    cv2.putText(
        frame,
        f"N:{counts['north']} S:{counts['south']} E:{counts['east']} W:{counts['west']}",
        (20, 100),
        cv2.FONT_HERSHEY_SIMPLEX,
        1,
        (0, 255, 255),
        3
    )

    # =========================
    # BACKEND UPDATE
    # =========================

    try:
        requests.post(
            "http://localhost:5000/api/update-counts",
            json=counts
        )
    except Exception as e:
        print("Backend connection error:", e)

    # =========================
    # SAVE + SHOW FRAME
    # =========================

    cv2.imwrite("../backend/public/latest.jpg", frame)

    cv2.imshow("Traffic Detection", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()