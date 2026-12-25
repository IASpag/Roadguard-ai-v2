const SUPABASE_URL = "https://aovchtulaolzjjhiyqfw.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "sb_publishable_xiPKYXsGskDARgCd5hrl3g_whvUQAZd";
const ROADGUARD_STORAGE_KEY = "roadguard_reports_v1";

const isConfigured =
  window.supabase &&
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("YOUR_PROJECT_ID") &&
  !SUPABASE_ANON_KEY.includes("YOUR_ANON_PUBLIC_KEY");

const sb = isConfigured
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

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
    photo: "",
    created_at: "2026-12-20T09:15:00.000Z"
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
    photo: "",
    created_at: "2026-12-21T14:30:00.000Z"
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
    photo: "",
    created_at: "2026-12-22T11:05:00.000Z"
  }
];

function readLocal() {
  try {
    return JSON.parse(localStorage.getItem(ROADGUARD_STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeLocal(reports) {
  try {
    localStorage.setItem(ROADGUARD_STORAGE_KEY, JSON.stringify(reports));
  } catch {}
}

window.RoadGuardStorage = {
  isCloud: Boolean(sb),

  async getAll() {
    if (!sb) return readLocal();
    const { data, error } = await sb
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      console.error("Supabase getAll error:", error);
      return readLocal();
    }
    writeLocal(data || []);
    return data || [];
  },

  async add(report) {
    const row = {
      id: report.id,
      type: report.type,
      severity: report.severity,
      status: report.status || "Open",
      lat: report.lat ?? null,
      lng: report.lng ?? null,
      location: report.location,
      notes: report.notes,
      photo: report.photo || "",
      created_at: report.createdAt || report.created_at || new Date().toISOString()
    };

    if (!sb) {
      const next = [row, ...readLocal()];
      writeLocal(next);
      return row;
    }

    const { error } = await sb.from("reports").insert([row]);
    if (error) throw error;
    writeLocal([row, ...readLocal().filter((r) => r.id !== row.id)]);
    return row;
  },

  async updateStatus(id, status) {
    if (!sb) {
      writeLocal(readLocal().map((r) => (r.id === id ? { ...r, status } : r)));
      return;
    }
    const { error } = await sb.from("reports").update({ status }).eq("id", id);
    if (error) throw error;
    writeLocal(readLocal().map((r) => (r.id === id ? { ...r, status } : r)));
  },

  async remove(id) {
    if (!sb) {
      writeLocal(readLocal().filter((r) => r.id !== id));
      return;
    }
    const { error } = await sb.from("reports").delete().eq("id", id);
    if (error) throw error;
    writeLocal(readLocal().filter((r) => r.id !== id));
  },

  async clearAll() {
    if (!sb) {
      localStorage.removeItem(ROADGUARD_STORAGE_KEY);
      return;
    }
    const { error } = await sb.from("reports").delete().neq("id", "");
    if (error) throw error;
    localStorage.removeItem(ROADGUARD_STORAGE_KEY);
  },

  async seedSamples() {
    if (!sb) {
      writeLocal(SAMPLE_REPORTS);
      return SAMPLE_REPORTS;
    }
    const { error } = await sb.from("reports").upsert(SAMPLE_REPORTS, { onConflict: "id" });
    if (error) throw error;
    return this.getAll();
  },

  async exportJSON() {
    const data = await this.getAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `roadguard-reports-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async importJSON(file) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) throw new Error("JSON must be an array of reports.");

    if (!sb) {
      const next = [...parsed, ...readLocal()];
      writeLocal(next);
      return next;
    }

    const rows = parsed.map((r) => ({
      id: r.id || `RG-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 100)}`,
      type: r.type || "Pothole",
      severity: r.severity || "Medium",
      status: r.status || "Open",
      lat: r.lat ?? null,
      lng: r.lng ?? null,
      location: r.location || "Unknown",
      notes: r.notes || "",
      photo: r.photo || "",
      created_at: r.createdAt || r.created_at || new Date().toISOString()
    }));

    const { error } = await sb.from("reports").upsert(rows, { onConflict: "id" });
    if (error) throw error;
    return this.getAll();
  }
};
