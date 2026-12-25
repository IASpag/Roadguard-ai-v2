const SUPABASE_URL = "https://YOUR_PROJECT_ID.supabase.co";
const SUPABASE_ANON_KEY = "YOUR_ANON_PUBLIC_KEY";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

window.RoadGuardStorage = {
  async getAll() {
    const { data, error } = await sb
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      console.error("Load error:", error);
      return [];
    }
    return data || [];
  },

  async add(report) {
    const { error } = await sb.from("reports").insert([report]);
    if (error) throw error;
    return report;
  },

  async updateStatus(id, status) {
    const { error } = await sb.from("reports").update({ status }).eq("id", id);
    if (error) throw error;
  },

  async remove(id) {
    const { error } = await sb.from("reports").delete().eq("id", id);
    if (error) throw error;
  },

  async clearAll() {
    const { error } = await sb.from("reports").delete().neq("id", "");
    if (error) throw error;
  }
};
