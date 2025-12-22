const upload = document.getElementById("imageUpload");
const originalImage = document.getElementById("originalImage");
const predictedImage = document.getElementById("predictedImage");
const statusText = document.getElementById("statusText");

const imageSection = document.getElementById("imageSection");
const detectTable = document.getElementById("detectTable");
const metricTable = document.getElementById("metricTable");
const finalTable = document.getElementById("finalTable");

upload.addEventListener("change", async () => {
  const file = upload.files[0];
  if (!file) return;

  // Show sections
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

  try {
    const res = await fetch("http://127.0.0.1:5000/predict", {
      method: "POST",
      body: fd
    });

    const data = await res.json();

    predictedImage.src = "http://127.0.0.1:5000" + data.image;
    statusText.innerText = "✅ Prediction completed";

    // Detection table
    detectTable.innerHTML =
      `<tr><th>Disease</th><th>Confidence (%)</th></tr>` +
      data.detections.map(d =>
        `<tr><td>${d.disease}</td><td>${d.confidence}</td></tr>`
      ).join("");

    // Model performance (HORIZONTAL)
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

    // Final result
    finalTable.innerHTML = `
      <tr><th>Metric</th><th>Value</th></tr>
      <tr><td>Status</td><td>${data.final.status}</td></tr>
      <tr><td>Output Type</td><td>${data.final.output}</td></tr>
      <tr><td>Deployment Ready</td><td>${data.final.deploy}</td></tr>
    `;

  } catch (err) {
    console.error(err);
    statusText.innerText = "❌ Backend connection error";
  }
});
