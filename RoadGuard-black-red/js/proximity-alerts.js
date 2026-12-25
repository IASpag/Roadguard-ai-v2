(() => {
  const RADIUS_M = 200;
  let watchId = null;
  let bannerEl = null;
  let cachedReports = [];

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
    bannerEl.className = "rg-banner";
    bannerEl.setAttribute("role", "alert");
    bannerEl.style.display = "none";

    const text = document.createElement("span");
    text.className = "rg-text";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Dismiss";
    btn.className = "btn";
    btn.onclick = () => {
      bannerEl.style.display = "none";
    };

    bannerEl.append(text, btn);
    document.body.appendChild(bannerEl);
    return bannerEl;
  }

  async function refreshReports() {
    if (window.RoadGuardStorage?.getAll) {
      cachedReports = await window.RoadGuardStorage.getAll();
    } else {
      try {
        cachedReports = JSON.parse(localStorage.getItem("roadguard_reports_v1") || "[]");
      } catch {
        cachedReports = [];
      }
    }
  }

  function checkLocation(lat, lng) {
    let closest = null;
    for (const r of cachedReports) {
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

  async function startWatch() {
    await refreshReports();
    if (!navigator.geolocation || watchId !== null) return;
    watchId = navigator.geolocation.watchPosition(
      (pos) => checkLocation(pos.coords.latitude, pos.coords.longitude),
      () => {},
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 }
    );
  }

  window.RoadGuardProximity = {
    start: startWatch,
    refresh: refreshReports,
    async simulateAt(lat, lng) {
      await refreshReports();
      checkLocation(Number(lat), Number(lng));
    }
  };

  window.addEventListener("DOMContentLoaded", () => {
    refreshReports();
    setInterval(refreshReports, 30000);
    startWatch();
  });
})();
