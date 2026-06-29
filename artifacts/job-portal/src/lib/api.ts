// Helper to get auth headers from localStorage
export function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("djjobs_token");
  if (token) return { Authorization: `Bearer ${token}` };
  return {};
}
