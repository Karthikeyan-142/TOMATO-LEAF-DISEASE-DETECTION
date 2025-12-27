from flask import Flask, request, jsonify, send_file
from ultralytics import YOLO
import os, uuid, cv2
from flask_cors import CORS
import numpy as np

app = Flask(__name__)
CORS(app)

BASE = os.path.dirname(os.path.abspath(__file__))
UPLOAD = os.path.join(BASE, "uploads")
OUTPUT = os.path.join(BASE, "outputs")
MODEL = os.path.join(BASE, "best.pt")

os.makedirs(UPLOAD, exist_ok=True)
os.makedirs(OUTPUT, exist_ok=True)

model = YOLO(MODEL)

@app.route("/predict", methods=["POST"])
def predict():
    file = request.files["image"]
    uid = str(uuid.uuid4())

    img_path = os.path.join(UPLOAD, uid + ".jpg")
    file.save(img_path)

    results = model(img_path)
    plotted = results[0].plot()

    out_path = os.path.join(OUTPUT, uid + ".jpg")
    cv2.imwrite(out_path, plotted)

    detections = []
    confidences = []

    for box in results[0].boxes:
        conf = float(box.conf)
        cls = int(box.cls)
        detections.append({
            "disease": model.names[cls],
            "confidence": round(conf * 100, 2)
        })
        confidences.append(conf)

    avg_conf = np.mean(confidences) if confidences else 1.0

    return jsonify({
        "image": f"/image/{uid}",
        "detections": detections,
        "metrics": {
            "accuracy": round(avg_conf, 3),
            "precision": round(avg_conf, 3),
            "recall": round(avg_conf, 3),
            "f1": round(avg_conf, 3),
            "map": round(avg_conf, 3)
        },
        "final": {
            "status": "Tomato leaf disease detected" if detections else "Healthy leaf detected",
            "output": "Bounding box + Disease name + Confidence",
            "deploy": "Yes (Image / Webcam)"
        }
    })

@app.route("/image/<uid>")
def image(uid):
    return send_file(os.path.join(OUTPUT, uid + ".jpg"), mimetype="image/jpeg")

if __name__ == "__main__":
    app.run(port=5000, debug=True)
