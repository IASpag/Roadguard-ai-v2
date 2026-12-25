(() => {
  const RADIUS_M = 200;
  let watchId = null;
  let bannerEl = null;

  function distanceMeters(lat1, lng1, lat2, lng2) {
    if ([lat1, lng1, lat2, lng2].some((v) => !Number.isFinite(v))) return Infinity;
    const R = 6371000;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function ensureBanner() {
    if (bannerEl) return bannerEl;
    bannerEl = document.createElement("div");
    bannerEl.style.cssText =
      "position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;display:none;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;border-radius:14px;background:#141214;color:#f5f5f5;border:2px solid #dc2626;font-family:system-ui,sans-serif;font-size:14px;box-shadow:0 12px 32px rgba(0,0,0,0.55);";

    const text = document.createElement("span");
    text.className = "rg-text";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Dismiss";
    btn.style.cssText =
      "background:#dc2626;color:#ffffff;border:none;border-radius:999px;padding:6px 14px;font-weight:700;cursor:pointer;";
    btn.onclick = () => {
      bannerEl.style.display = "none";
    };

    bannerEl.append(text, btn);
    document.body.appendChild(bannerEl);
    return bannerEl;
  }

  function getReports() {
    if (window.RoadGuardStorage?.getAll) return window.RoadGuardStorage.getAll();
    try {
      return JSON.parse(localStorage.getItem("roadguard_reports_v1") || "[]");
    } catch {
      return [];
    }
  }

  function checkLocation(lat, lng) {
    let closest = null;
    for (const r of getReports()) {
      if (!r || r.status === "Resolved") continue;
      const dist = distanceMeters(lat, lng, Number(r.lat), Number(r.lng));
      if (dist <= RADIUS_M && (!closest || dist < closest.dist)) {
        closest = { report: r, dist };
      }
    }

    const el = ensureBanner();
    if (!closest) {
      el.style.display = "none";
      return;
    }

    const { report, dist } = closest;
    el.querySelector(".rg-text").textContent =
      `Hazard ahead: ${report.type || "Pothole"} in ${Math.round(dist)}m (${report.location || "nearby"})`;
    el.style.display = "flex";
  }

  function startWatch() {
    if (!navigator.geolocation || watchId !== null) return;
    watchId = navigator.geolocation.watchPosition(
      (pos) => checkLocation(pos.coords.latitude, pos.coords.longitude),
      (err) => {
        if (err && err.code === err.PERMISSION_DENIED) {
          stopWatch();
        }
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
  }

  function stopWatch() {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
    if (bannerEl) bannerEl.style.display = "none";
  }

  window.RoadGuardProximity = {
    start: startWatch,
    stop: stopWatch,
    simulateAt(lat, lng) {
      checkLocation(Number(lat), Number(lng));
    }
  };

  window.addEventListener("DOMContentLoaded", () => {
    if (location.protocol === "file:") return;

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((res) => {
          if (res.state !== "denied") {
            startWatch();
          }
        })
        .catch(() => startWatch());
    } else {
      startWatch();
    }
  });
})();
