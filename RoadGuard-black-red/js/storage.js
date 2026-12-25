const ROADGUARD_STORAGE_KEY = "roadguard_reports_v1";

const SAMPLE_REPORTS = [
  {
    id: "RG-1001",
    type: "Pothole",
    severity: "High",
    status: "Open",
    lat: 28.4744,
    lng: 77.504,
    location: "Knowledge Park III Main Rd, Greater Noida",
    notes: "Deep crater near bus stop lane.",
    createdAt: "2026-12-20T09:15:00.000Z"
  },
  {
    id: "RG-1002",
    type: "Waterlogging",
    severity: "Medium",
    status: "In Progress",
    lat: 28.4682,
    lng: 77.5125,
    location: "Pari Chowk Approach, Greater Noida",
    notes: "Drainage blocked after morning spill.",
    createdAt: "2026-12-21T14:30:00.000Z"
  },
  {
    id: "RG-1003",
    type: "Debris",
    severity: "Low",
    status: "Resolved",
    lat: 28.4811,
    lng: 77.4988,
    location: "Sector Alpha Service Lane",
    notes: "Gravel cleared by crew.",
    createdAt: "2026-12-22T11:05:00.000Z"
  }
];

window.RoadGuardStorage = {
  getAll() {
    try {
      const raw = localStorage.getItem(ROADGUARD_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },
  saveAll(reports) {
    localStorage.setItem(ROADGUARD_STORAGE_KEY, JSON.stringify(reports));
  },
  seedSamples(force = false) {
    const current = this.getAll();
    if (current.length > 0 && !force) return current;
    const merged = force ? [...SAMPLE_REPORTS] : [...current, ...SAMPLE_REPORTS];
    this.saveAll(merged);
    return merged;
  },
  exportJSON() {
    const blob = new Blob([JSON.stringify(this.getAll(), null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `roadguard-reports-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },
  importJSON(file, { replace = false } = {}) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!Array.isArray(parsed)) throw new Error("JSON must be an array of reports.");
          const next = replace ? parsed : [...this.getAll(), ...parsed];
          this.saveAll(next);
          resolve(next);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }
};