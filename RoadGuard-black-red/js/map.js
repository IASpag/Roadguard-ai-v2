(() => {
  const STORAGE_KEY = "roadguard_reports_v1";
  const DEFAULT_CENTER = [28.4744, 77.504]; // Knowledge Park III / Greater Noida
  const DEFAULT_ZOOM = 13;

  const LOCATION_COORDS = {
    "knowledge park iii": [28.4744, 77.504],
    "pari chowk": [28.4658, 77.5105],
    "sector alpha": [28.4721, 77.5168]
  };

  const mapEl = document.getElementById("roadguard-map");
  const filterEl = document.getElementById("map-status-filter");
  const seedBtn = document.getElementById("map-seed-btn");
  const fitBtn = document.getElementById("map-fit-btn");
  const noteEl = document.getElementById("map-status-note");

  if (!mapEl) return;

  if (typeof L === "undefined") {
    if (noteEl) {
      noteEl.textContent =
        "Leaflet failed to load. Check your internet connection and refresh.";
    }
    return;
  }

  // Light background while tiles load
  mapEl.style.background = "#e5e7eb";

  const map = L.map(mapEl, { scrollWheelZoom: true }).setView(
    DEFAULT_CENTER,
    DEFAULT_ZOOM
  );

  // Primary: Bright, Google Maps-style, no API key required
  const esriStreet = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    {
      maxZoom: 19,
      attribution: "Tiles &copy; Esri"
    }
  ).addTo(map);

  // Fallback: OpenStreetMap
  const osmTiles = L.tileLayer(
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors"
    }
  );

  let fallbackActive = false;
  esriStreet.on("tileerror", () => {
    if (!fallbackActive) {
      fallbackActive = true;
      map.removeLayer(esriStreet);
      osmTiles.addTo(map);
    }
  });

  const markersLayer = L.layerGroup().addTo(map);

  function loadReports() {
    if (window.RoadGuardStorage?.getAll) return window.RoadGuardStorage.getAll();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function resolveCoords(report, index) {
    const lat = Number(report.lat);
    const lng = Number(report.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];

    const loc = String(report.location || "").toLowerCase();
    for (const [key, coords] of Object.entries(LOCATION_COORDS)) {
      if (loc.includes(key)) {
        const jitter = (index % 3) * 0.0012;
        return [coords[0] + jitter, coords[1] - jitter];
      }
    }
    const angle = index * 1.1;
    return [
      DEFAULT_CENTER[0] + Math.sin(angle) * 0.01,
      DEFAULT_CENTER[1] + Math.cos(angle) * 0.01
    ];
  }

  function severityColor(severity) {
    switch (String(severity || "").toLowerCase()) {
      case "critical": return "#991b1b";
      case "high":     return "#dc2626";
      case "medium":   return "#f59e0b";
      default:         return "#22c55e";
    }
  }

  function renderMarkers(shouldFit = false) {
    markersLayer.clearLayers();
    const all = loadReports();
    const selectedStatus = filterEl ? filterEl.value : "All";
    const visible =
      selectedStatus === "All"
        ? all
        : all.filter((r) => r.status === selectedStatus);

    const bounds = [];

    visible.forEach((report, idx) => {
      const [lat, lng] = resolveCoords(report, idx);
      bounds.push([lat, lng]);

      L.circleMarker([lat, lng], {
        radius: 9,
        color: "#ffffff",
        weight: 2,
        fillColor: severityColor(report.severity),
        fillOpacity: 0.92
      })
        .bindPopup(`
          <strong>${report.id || "Report"}</strong> — ${report.type || "Hazard"}<br/>
          <b>Severity:</b> ${report.severity || "Unknown"}<br/>
          <b>Status:</b> ${report.status || "Open"}<br/>
          <b>Location:</b> ${report.location || "N/A"}<br/>
          <span>${report.notes || ""}</span>
        `)
        .addTo(markersLayer);
    });

    if (shouldFit && bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    }

    if (noteEl) {
      noteEl.textContent =
        visible.length === 0
          ? "No reports match this filter. Click Seed Sample Reports or submit one on Report."
          : `Showing ${visible.length} of ${all.length} report(s).`;
    }
  }

  filterEl?.addEventListener("change", () => renderMarkers(true));

  seedBtn?.addEventListener("click", () => {
    if (window.RoadGuardStorage?.seedSamples) {
      window.RoadGuardStorage.seedSamples(true);
      renderMarkers(true);
    }
  });

  fitBtn?.addEventListener("click", () => renderMarkers(true));

  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) renderMarkers(false);
  });

  setTimeout(() => {
    map.invalidateSize();
    renderMarkers(true);
  }, 200);

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => map.invalidateSize()).observe(mapEl);
  }

  renderMarkers(true);
})();
