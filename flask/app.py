import cv2
import numpy as np
from flask import Flask, Response
from flask_cors import CORS
from ultralytics import YOLO

app = Flask(__name__)
CORS(app)

# Load the model 
model = YOLO("yolov8n-pose.pt")

def generate_frames():
    # Attempting to open the camera (try removing cv2.CAP_DSHOW if it fails to open)
    cap = cv2.VideoCapture(0, cv2.CAP_DSHOW) 
    print("📷 Camera ON")
    
    # Dictionary to store previous positions for movement tracking
    history = {}
    MOVEMENT_THRESH = 10 

    try:
        while True:
            success, frame = cap.read()
            if not success:
                print("Failed to grab frame.")
                break

            # --- THE FIX IS HERE ---
            # Added tracker="bytetrack.yaml" to stop the "matching points" warning and improve performance
            results = model.track(frame, persist=True, classes=0, tracker="bytetrack.yaml", verbose=False)

            for r in results:
                # Tell YOLO to draw the stick figure, but NOT its default boxes
                annotated_frame = r.plot(boxes=False)

                # Ensure YOLO found a person, assigned an ID, and found skeletal points
                if r.boxes is not None and r.boxes.id is not None and r.keypoints is not None:
                    
                    boxes = r.boxes.xyxy.cpu().numpy()
                    track_ids = r.boxes.id.int().cpu().tolist()
                    keypoints = r.keypoints.xy.cpu().numpy()

                    for box, track_id, kp in zip(boxes, track_ids, keypoints):
                        x1, y1, x2, y2 = box
                        center_x, center_y = (x1 + x2) / 2, (y1 + y2) / 2
                        w, h = x2 - x1, y2 - y1
                        
                        action = "Standing" # Default state

                        # Ensure enough keypoints are detected to do math
                        if len(kp) >= 15 and kp[11][0] != 0:
                            hip_y = (kp[11][1] + kp[12][1]) / 2
                            knee_y = (kp[13][1] + kp[14][1]) / 2
                            
                            # LOGIC 1: Sleeping (Lying down)
                            if w > h * 1.2: 
                                action = "Sleeping"
                                
                            # LOGIC 2: Sitting
                            elif abs(hip_y - knee_y) < (h * 0.15): 
                                action = "Sitting"
                                
                            # LOGIC 3: Moving
                            else:
                                if track_id in history:
                                    old_x, old_y = history[track_id]
                                    dist = np.sqrt((center_x - old_x)**2 + (center_y - old_y)**2)
                                    
                                    if dist > MOVEMENT_THRESH:
                                        action = "Moving"
                                
                                # Update history for next frame
                                history[track_id] = (center_x, center_y)

                        # --- DRAWING CUSTOM COLORED BOXES & LABELS ---
                        if action == "Sleeping":
                            color = (0, 0, 255)   # Red
                        elif action == "Moving":
                            color = (0, 165, 255) # Orange
                        elif action == "Sitting":
                            color = (255, 255, 0) # Cyan
                        else:
                            color = (0, 255, 0)   # Green

                        cv2.rectangle(annotated_frame, (int(x1), int(y1)), (int(x2), int(y2)), color, 2)
                        
                        label = f"ID:{track_id} {action}"
                        (text_width, text_height), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2)
                        
                        cv2.rectangle(annotated_frame, 
                                      (int(x1), int(y1) - text_height - 10), 
                                      (int(x1) + text_width + 10, int(y1)), 
                                      color, -1)
                        
                        cv2.putText(annotated_frame, label, 
                                    (int(x1) + 5, int(y1) - 5), 
                                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
                else:
                    # If no one is detected, just show the raw frame
                    annotated_frame = frame

            # Encode the frame as a JPEG for streaming
            _, buffer = cv2.imencode(".jpg", annotated_frame)
            
            yield (
                b"--frame\r\n"
                b"Content-Type: image/jpeg\r\n\r\n" +
                buffer.tobytes() +
                b"\r\n"
            )

    finally:
        cap.release()
        print("📷 Camera OFF")

# --- HOME PAGE ROUTE ---
@app.route("/")
def index():
    return """
    <div style="font-family: sans-serif; text-align: center; margin-top: 50px;">
        <h1>🟢 Flask Server is Running!</h1>
        <p>Your YOLO camera stream is active.</p>
        <a href="/video_feed" style="display: inline-block; padding: 10px 20px; background: #3B82F6; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">
            View Live Camera
        </a>
    </div>
    """

@app.route("/video_feed")
def video_feed():
    return Response(
        generate_frames(),
        mimetype="multipart/x-mixed-replace; boundary=frame"
    )

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001)