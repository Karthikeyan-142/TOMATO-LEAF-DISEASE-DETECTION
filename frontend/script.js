const upload = document.getElementById("imageUpload");
const cameraBtn = document.getElementById("cameraBtn");
const captureBtn = document.getElementById("captureBtn");
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const originalImage = document.getElementById("originalImage");
const predictedImage = document.getElementById("predictedImage");
const statusText = document.getElementById("statusText");

const imageSection = document.getElementById("imageSection");
const detectTable = document.getElementById("detectTable");
const metricTable = document.getElementById("metricTable");
const finalTable = document.getElementById("finalTable");

let stream = null;

/* IMAGE UPLOAD (OLD LOGIC) */
upload.addEventListener("change", () => {
  const file = upload.files[0];
  if (file) sendToBackend(file);
});

/* CAMERA START */
cameraBtn.addEventListener("click", async () => {
  stream = await navigator.mediaDevices.getUserMedia({ video: true });
  video.srcObject = stream;
  video.classList.remove("hidden");
  captureBtn.classList.remove("hidden");
});

/* CAMERA CAPTURE */
captureBtn.addEventListener("click", () => {
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.drawImage(video, 0, 0);

  // STOP CAMERA
  stream.getTracks().forEach(t => t.stop());
  video.classList.add("hidden");
  captureBtn.classList.add("hidden");

  canvas.toBlob(blob => {
    const file = new File([blob], "camera.jpg", { type: "image/jpeg" });
    sendToBackend(file);
  });
});

/* COMMON PREDICTION FUNCTION */
function sendToBackend(file) {

  imageSection.classList.remove("hidden");
  detectTable.classList.remove("hidden");
  metricTable.classList.remove("hidden");
  finalTable.classList.remove("hidden");
  document.getElementById("detHead").classList.remove("hidden");
  document.getElementById("perfHead").classList.remove("hidden");
  document.getElementById("finalHead").classList.remove("hidden");
  document.getElementById("slogan").classList.add("hidden");

  originalImage.src = URL.createObjectURL(file);
  statusText.innerText = "⏳ Processing image...";

  const fd = new FormData();
  fd.append("image", file);

  fetch("http://127.0.0.1:5000/predict", {
    method: "POST",
    body: fd
  })
    .then(res => res.json())
    .then(data => {
      predictedImage.src = "http://127.0.0.1:5000" + data.image;
      statusText.innerText = "✅ Prediction completed";

      detectTable.innerHTML =
        `<tr><th>Disease</th><th>Confidence (%)</th></tr>` +
        data.detections.map(d =>
          `<tr><td>${d.disease}</td><td>${d.confidence}</td></tr>`
        ).join("");

      metricTable.innerHTML = `
        <tr>
          <th>Accuracy</th>
          <th>F1-Score</th>
          <th>mAP@0.5</th>
          <th>Precision</th>
          <th>Recall</th>
        </tr>
        <tr>
          <td>${(data.metrics.accuracy*100).toFixed(1)}%</td>
          <td>${(data.metrics.f1*100).toFixed(1)}%</td>
          <td>${(data.metrics.map*100).toFixed(1)}%</td>
          <td>${(data.metrics.precision*100).toFixed(1)}%</td>
          <td>${(data.metrics.recall*100).toFixed(1)}%</td>
        </tr>
      `;

      finalTable.innerHTML = `
        <tr><th>Metric</th><th>Value</th></tr>
        <tr><td>Status</td><td>${data.final.status}</td></tr>
        <tr><td>Output Type</td><td>${data.final.output}</td></tr>
        <tr><td>Deployment Ready</td><td>${data.final.deploy}</td></tr>
      `;

      // AUTO GO TO RESULT SECTION
      imageSection.scrollIntoView({ behavior: "smooth" });
    })
    .catch(() => {
      statusText.innerText = "❌ Backend connection error";
    });
}
