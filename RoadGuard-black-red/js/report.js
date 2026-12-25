const form = document.getElementById("report-form");
const gpsBtn = document.getElementById("gps-btn");
const locationInput = document.getElementById("location");
const photoInput = document.getElementById("photo");
const photoPreview = document.getElementById("photo-preview");
const statusBanner = document.getElementById("status-banner");

// Camera modal elements
const openCameraBtn = document.getElementById("openCameraBtn");
const cameraModal = document.getElementById("cameraModal");
const camVideo = document.getElementById("camVideo");
const camCanvas = document.getElementById("camCanvas");
const camPreview = document.getElementById("camPreview");
const captureBtn = document.getElementById("captureBtn");
const retakeBtn = document.getElementById("retakeBtn");
const usePhotoBtn = document.getElementById("usePhotoBtn");
const fallbackFileInput = document.getElementById("fallbackFileInput");
const closeCamBtn = document.getElementById("closeCamBtn");

const STORAGE_KEY = "roadguard_reports_v1";

let latestPhotoDataUrl = "";
let pendingCapturedDataUrl = "";
let latestCoords = { lat: null, lng: null };
let cameraStream = null;

// Grab GPS coordinates + reverse-geocode area name
gpsBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showStatus("Geolocation is not supported by your browser.");
    return;
  }

  gpsBtn.textContent = "Locating...";
  gpsBtn.disabled = true;

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const latNum = pos.coords.latitude;
      const lngNum = pos.coords.longitude;
      latestCoords = { lat: latNum, lng: lngNum };

      const coordText = `${latNum.toFixed(5)}, ${lngNum.toFixed(5)}`;
      const areaName = await reverseGeocodeArea(latNum, lngNum);

      locationInput.value = areaName ? `${areaName} (${coordText})` : coordText;
      gpsBtn.textContent = "Use GPS";
      gpsBtn.disabled = false;
    },
    () => {
      showStatus("Could not fetch GPS. Please type the location manually.");
      gpsBtn.textContent = "Use GPS";
      gpsBtn.disabled = false;
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
});

async function reverseGeocodeArea(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return "";
    const data = await res.json();
    const addr = data.address || {};

    const parts = [
      addr.road || addr.pedestrian || addr.neighbourhood,
      addr.suburb || addr.village || addr.town || addr.city_district,
      addr.city || addr.state_district,
    ].filter(Boolean);

    return parts.slice(0, 3).join(", ") || data.display_name || "";
  } catch {
    return "";
  }
}

// Preview uploaded image (compressed to stay small in localStorage)
photoInput.addEventListener("change", async () => {
  const file = photoInput.files[0];
  if (!file) {
    latestPhotoDataUrl = "";
    photoPreview.style.display = "none";
    return;
  }

  try {
    latestPhotoDataUrl = await fileToCompressedDataUrl(file);
    photoPreview.src = latestPhotoDataUrl;
    photoPreview.style.display = "block";
  } catch {
    showStatus("Could not read the selected image.");
  }
});

// Open camera popup
openCameraBtn?.addEventListener("click", async () => {
  pendingCapturedDataUrl = "";
  resetModalPreviewState();
  cameraModal.style.display = "flex";

  if (!navigator.mediaDevices?.getUserMedia) {
    showStatus("Live camera unavailable here. Use Upload File inside the popup.");
    return;
  }

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
    camVideo.srcObject = cameraStream;
  } catch {
    showStatus("Camera permission denied or busy. You can still use Upload File.");
  }
});

// Capture frame from live video
captureBtn?.addEventListener("click", () => {
  if (!camVideo.videoWidth || !camVideo.videoHeight) {
    showStatus("Camera is not ready yet. Try Upload File.");
    return;
  }

  const maxWidth = 960;
  const scale = Math.min(1, maxWidth / camVideo.videoWidth);
  camCanvas.width = Math.round(camVideo.videoWidth * scale);
  camCanvas.height = Math.round(camVideo.videoHeight * scale);

  const ctx = camCanvas.getContext("2d");
  ctx.drawImage(camVideo, 0, 0, camCanvas.width, camCanvas.height);

  pendingCapturedDataUrl = camCanvas.toDataURL("image/jpeg", 0.75);
  camPreview.src = pendingCapturedDataUrl;

  camVideo.style.display = "none";
  camPreview.style.display = "block";
  captureBtn.style.display = "none";
  retakeBtn.style.display = "inline-block";
  usePhotoBtn.style.display = "inline-block";
});

// Retake photo
retakeBtn?.addEventListener("click", () => {
  pendingCapturedDataUrl = "";
  resetModalPreviewState();
});

// Accept captured/fallback photo into the form
usePhotoBtn?.addEventListener("click", () => {
  if (!pendingCapturedDataUrl) return;

  latestPhotoDataUrl = pendingCapturedDataUrl;
  photoInput.value = "";
  photoPreview.src = latestPhotoDataUrl;
  photoPreview.style.display = "block";
  closeCameraModal();
});

// Fallback file input inside popup
fallbackFileInput?.addEventListener("change", async () => {
  const file = fallbackFileInput.files[0];
  if (!file) return;

  try {
    pendingCapturedDataUrl = await fileToCompressedDataUrl(file);
    camPreview.src = pendingCapturedDataUrl;

    camVideo.style.display = "none";
    camPreview.style.display = "block";
    captureBtn.style.display = "none";
    retakeBtn.style.display = "inline-block";
    usePhotoBtn.style.display = "inline-block";
  } catch {
    showStatus("Could not load that image.");
  }
});

// Close popup & stop camera stream
closeCamBtn?.addEventListener("click", closeCameraModal);
cameraModal?.addEventListener("click", (e) => {
  if (e.target === cameraModal) closeCameraModal();
});

function closeCameraModal() {
  stopCameraStream();
  cameraModal.style.display = "none";
  fallbackFileInput.value = "";
  pendingCapturedDataUrl = "";
  resetModalPreviewState();
}

function stopCameraStream() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }
  camVideo.srcObject = null;
}

function resetModalPreviewState() {
  camPreview.style.display = "none";
  camPreview.removeAttribute("src");
  camVideo.style.display = "block";
  captureBtn.style.display = "inline-block";
  retakeBtn.style.display = "none";
  usePhotoBtn.style.display = "none";
}

function fileToCompressedDataUrl(file, maxWidth = 960, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Save report via RoadGuardStorage (with localStorage fallback)
form.addEventListener("submit", (e) => {
  e.preventDefault();

  const report = {
    id: `RG-${Date.now().toString().slice(-6)}`,
    type: document.getElementById("issue-type").value,
    severity: document.getElementById("severity").value,
    lat: latestCoords.lat,
    lng: latestCoords.lng,
    location: locationInput.value.trim(),
    notes: document.getElementById("notes").value.trim(),
    photo: latestPhotoDataUrl,
    status: "Open",
    createdAt: new Date().toISOString(),
  };

  try {
    if (window.RoadGuardStorage) {
      const existing = window.RoadGuardStorage.getAll();
      existing.unshift(report);
      window.RoadGuardStorage.saveAll(existing);
    } else {
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      existing.unshift(report);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    }
  } catch {
    showStatus(
      "Storage limit reached (often from large photos). Try a smaller photo or export/clear old reports."
    );
    return;
  }

  form.reset();
  latestPhotoDataUrl = "";
  latestCoords = { lat: null, lng: null };
  photoPreview.style.display = "none";
  photoPreview.removeAttribute("src");

  showStatus(`Report ${report.id} saved! Open the Map or Admin page to view it.`);
});

function showStatus(message) {
  statusBanner.textContent = message;
  statusBanner.style.display = "block";
}