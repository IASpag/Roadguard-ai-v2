const statsEl = document.getElementById("admin-stats");
const rowsEl = document.getElementById("admin-rows");
const filterEl = document.getElementById("status-filter");
const clearAllBtn = document.getElementById("clear-all-btn");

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

async function renderTable() {
  const reports = await window.RoadGuardStorage.getAll();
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

rowsEl.addEventListener("change", async (e) => {
  const id = e.target.getAttribute("data-id");
  if (!id) return;
  await window.RoadGuardStorage.updateStatus(id, e.target.value);
  await renderTable();
});

rowsEl.addEventListener("click", async (e) => {
  const id = e.target.getAttribute("data-delete");
  if (!id) return;
  await window.RoadGuardStorage.remove(id);
  await renderTable();
});

filterEl.addEventListener("change", renderTable);

clearAllBtn.addEventListener("click", async () => {
  if (!confirm("Delete ALL reports for ALL users?")) return;
  await window.RoadGuardStorage.clearAll();
  await renderTable();
});

renderTable();

const seedBtn = document.getElementById("seed-samples-btn");
const exportBtn = document.getElementById("export-json-btn");
const importInput = document.getElementById("import-json-input");

seedBtn?.addEventListener("click", async () => {
  await window.RoadGuardStorage.seedSamples();
  await renderTable();
});

exportBtn?.addEventListener("click", () => {
  window.RoadGuardStorage.exportJSON();
});

importInput?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    await window.RoadGuardStorage.importJSON(file);
    await renderTable();
  } catch (err) {
    alert(`Import failed: ${err.message}`);
  } finally {
    e.target.value = "";
  }
});
