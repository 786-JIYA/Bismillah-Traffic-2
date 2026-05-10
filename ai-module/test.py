from ultralytics import YOLO
import cv2

model = YOLO(
    r"D:\Desktop\all\Bismillah-Traffic\ai-module\ambulance-dataset\runs\detect\ambulance-detector-4\weights\best.pt"
)

results = model(
    r"D:\Desktop\all\Bismillah-Traffic\ai-module\test.jpg"
)

results[0].show()