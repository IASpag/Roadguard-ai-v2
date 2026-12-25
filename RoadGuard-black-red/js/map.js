(() => {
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

  if (!mapEl || typeof L === "undefined") return;

  const map = L.map(mapEl).setView(DEFAULT_CENTER, DEFAULT_ZOOM);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  const markersLayer = L.layerGroup().addTo(map);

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
      case "high": return "#ef4444";
      case "medium": return "#facc15";
      default: return "#22c55e";
    }
  }

  async function renderMarkers(shouldFit = false) {
    markersLayer.clearLayers();
    const all = await window.RoadGuardStorage.getAll();
    const selectedStatus = filterEl ? filterEl.value : "All";
    const visible =
      selectedStatus === "All"
        ? all
        : all.filter((r) => r.status === selectedStatus);

    const bounds = [];

    visible.forEach((report, idx) => {
      const [lat, lng] = resolveCoords(report, idx);
      bounds.push([lat, lng]);

      const marker = L.circleMarker([lat, lng], {
        radius: 9,
        color: "#111111",
        weight: 2,
        fillColor: severityColor(report.severity),
        fillOpacity: 0.92
      });

      marker.bindPopup(`
        <strong>${report.id || "Report"}</strong> — ${report.type || "Hazard"}<br/>
        <b>Severity:</b> <span class="badge" data-tone="${report.severity}">${report.severity || "Unknown"}</span><br/>
        <b>Status:</b> <span class="badge" data-tone="${report.status || "Open"}">${report.status || "Open"}</span><br/>
        <b>Location:</b> ${report.location || "N/A"}<br/>
        <span>${report.notes || ""}</span>
      `);

      marker.addTo(markersLayer);
    });

    if (shouldFit && bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    }

    if (noteEl) {
      const sourceLabel = window.RoadGuardStorage.isCloud ? "live cloud database" : "local browser";
      noteEl.style.display = "block";
      noteEl.textContent =
        visible.length === 0
          ? "No reports match this filter. Click Seed Sample Reports or submit one on Report."
          : `Showing ${visible.length} of ${all.length} report(s) from ${sourceLabel}.`;
    }
  }

  filterEl?.addEventListener("change", () => renderMarkers(true));

  seedBtn?.addEventListener("click", async () => {
    seedBtn.disabled = true;
    try {
      await window.RoadGuardStorage.seedSamples();
      await renderMarkers(true);
    } finally {
      seedBtn.disabled = false;
    }
  });

  fitBtn?.addEventListener("click", () => renderMarkers(true));

  renderMarkers(true);
})();
