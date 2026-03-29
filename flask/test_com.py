import cv2

print("Attempting to open camera...")
cap = cv2.VideoCapture(0) # Change to 1 if needed

if not cap.isOpened():
    print("❌ ERROR: Cannot open camera.")
else:
    print("✅ Camera opened successfully!")
    success, frame = cap.read()
    if success:
        print("✅ Frame grabbed successfully! Shape:", frame.shape)
    else:
        print("❌ ERROR: Camera opened, but failed to grab frame.")
        
cap.release()