const STORAGE_KEY = "roadguard_reports_v1";
const statsEl = document.getElementById("admin-stats");
const rowsEl = document.getElementById("admin-rows");
const filterEl = document.getElementById("status-filter");
const clearAllBtn = document.getElementById("clear-all-btn");

function loadReports() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function saveReports(reports) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

function renderStats(reports) {
  const total = reports.length;
  const open = reports.filter((r) => r.status === "Open").length;
  const inProgress = reports.filter((r) => r.status === "In Progress").length;
  const resolved = reports.filter((r) => r.status === "Resolved").length;

  statsEl.innerHTML = `
    <div class="stat-card"><div class="stat-label">Total</div><div class="stat-value">${total}</div></div>
    <div class="stat-card"><div class="stat-label">Open</div><div class="stat-value">${open}</div></div>
    <div class="stat-card"><div class="stat-label">In Progress</div><div class="stat-value">${inProgress}</div></div>
    <div class="stat-card"><div class="stat-label">Resolved</div><div class="stat-value">${resolved}</div></div>
  `;
}

function renderTable() {
  const reports = loadReports();
  const filter = filterEl.value;
  renderStats(reports);

  const visible =
    filter === "All" ? reports : reports.filter((r) => r.status === filter);

  if (visible.length === 0) {
    rowsEl.innerHTML = `
      <tr>
        <td colspan="6" style="color: var(--muted); text-align: center; padding: 28px;">
          No reports found.
        </td>
      </tr>
    `;
    return;
  }

  rowsEl.innerHTML = visible
    .map(
      (r) => `
      <tr>
        <td>
          <strong>${r.id}</strong><br />
          <span style="color: var(--muted);">${r.type}</span>
        </td>
        <td><span class="badge" data-tone="${r.severity}">${r.severity}</span></td>
        <td>${r.location}</td>
        <td style="max-width: 240px; color: var(--muted);">${r.notes}</td>
        <td>
          <select class="status-select" data-id="${r.id}" data-tone="${r.status}">
            <option value="Open" ${r.status === "Open" ? "selected" : ""}>Open</option>
            <option value="In Progress" ${r.status === "In Progress" ? "selected" : ""}>In Progress</option>
            <option value="Resolved" ${r.status === "Resolved" ? "selected" : ""}>Resolved</option>
          </select>
        </td>
        <td>
          <button class="btn btn-danger" type="button" data-delete="${r.id}">Delete</button>
        </td>
      </tr>
    `
    )
    .join("");
}

rowsEl.addEventListener("change", (e) => {
  const id = e.target.getAttribute("data-id");
  if (!id) return;

  const reports = loadReports().map((r) =>
    r.id === id ? { ...r, status: e.target.value } : r
  );
  saveReports(reports);
  renderTable();
});

rowsEl.addEventListener("click", (e) => {
  const id = e.target.getAttribute("data-delete");
  if (!id) return;

  const reports = loadReports().filter((r) => r.id !== id);
  saveReports(reports);
  renderTable();
});

filterEl.addEventListener("change", renderTable);

clearAllBtn.addEventListener("click", () => {
  if (!confirm("Delete all saved reports from this browser?")) return;
  localStorage.removeItem(STORAGE_KEY);
  renderTable();
});

renderTable();

const seedBtn = document.getElementById("seed-samples-btn");
const exportBtn = document.getElementById("export-json-btn");
const importInput = document.getElementById("import-json-input");

seedBtn?.addEventListener("click", () => {
  RoadGuardStorage.seedSamples(true);
  renderTable();
});

exportBtn?.addEventListener("click", () => {
  RoadGuardStorage.exportJSON();
});

importInput?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    await RoadGuardStorage.importJSON(file, { replace: false });
    renderTable?.();
  } catch (err) {
    alert(`Import failed: ${err.message}`);
  } finally {
    e.target.value = "";
  }
});