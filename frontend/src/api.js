const BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function req(path, { method = "GET", body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let msg = "Request failed";
    try {
      const j = await res.json();
      msg = j.error || j.message || msg;
    } catch {}
    throw new Error(msg);
  }
  return res.headers.get("content-type")?.includes("application/json")
    ? res.json()
    : res.text();
}

export const api = {
  // --- Auth ---
  me: () => req("/api/auth/me"),
  login: (email, password) =>
    req("/api/auth/login", { method: "POST", body: { email, password } }),
  register: (data) => req("/api/auth/register", { method: "POST", body: data }),
  logout: () => req("/api/auth/logout", { method: "POST" }),

  // --- Users (admin) ---
  listUsers: () => req("/api/users"),
  createUser: (data) => req("/api/users", { method: "POST", body: data }),
  updateUser: (id, data) =>
    req(`/api/users/${id}`, { method: "PUT", body: data }),
  deleteUser: (id) => req(`/api/users/${id}`, { method: "DELETE" }),

  // --- Schools ---
  listSchools: () => req("/api/schools"),
  createSchool: (data) => req("/api/schools", { method: "POST", body: data }),
  updateSchool: (id, data) =>
    req(`/api/schools/${id}`, { method: "PUT", body: data }),
  deleteSchool: (id) => req(`/api/schools/${id}`, { method: "DELETE" }),

  // --- Classes ---
  listClasses: () => req("/api/classes"),
  createClass: (data) => req("/api/classes", { method: "POST", body: data }),
  updateClass: (id, data) =>
    req(`/api/classes/${id}`, { method: "PUT", body: data }),
  deleteClass: (id) => req(`/api/classes/${id}`, { method: "DELETE" }),

  // --- Subjects ---
  listSubjects: () => req("/api/subjects"),
  createSubject: (data) => req("/api/subjects", { method: "POST", body: data }),
  updateSubject: (id, data) =>
    req(`/api/subjects/${id}`, { method: "PUT", body: data }),
  deleteSubject: (id) => req(`/api/subjects/${id}`, { method: "DELETE" }),

  // --- Grades ---
  listGrades: (studentId) =>
    req(`/api/grades${studentId ? `?studentId=${studentId}` : ""}`),
  createGrade: (data) => req("/api/grades", { method: "POST", body: data }),
  updateGrade: (id, data) =>
    req(`/api/grades/${id}`, { method: "PUT", body: data }),
  deleteGrade: (id) => req(`/api/grades/${id}`, { method: "DELETE" }),

  // --- Absences ---
  listAbsences: (studentId) =>
    req(`/api/absences${studentId ? `?studentId=${studentId}` : ""}`),
  createAbsence: (data) => req("/api/absences", { method: "POST", body: data }),
  // (optional, if your backend supports it)
  updateAbsence: (id, data) =>
    req(`/api/absences/${id}`, { method: "PUT", body: data }),
  deleteAbsence: (id) => req(`/api/absences/${id}`, { method: "DELETE" }),

  // --- Parent Links ---
  listParentLinks: () => req("/api/parent-links"),
  createParentLink: (data) =>
    req("/api/parent-links", { method: "POST", body: data }),
  deleteParentLink: (id) =>
    req(`/api/parent-links/${id}`, { method: "DELETE" }),

  // --- Enrollments ---
  listEnrollments: () => req("/api/enrollments"),
  createEnrollment: (data) =>
    req("/api/enrollments", { method: "POST", body: data }),
  deleteEnrollment: (id) => req(`/api/enrollments/${id}`, { method: "DELETE" }),

  // --- Assignments ---
  listAssignments: () => req("/api/assignments"),
  createAssignment: (data) =>
    req("/api/assignments", { method: "POST", body: data }),
  deleteAssignment: (id) => req(`/api/assignments/${id}`, { method: "DELETE" }),
};
