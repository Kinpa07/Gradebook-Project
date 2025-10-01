import React, { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Dashboard({ user }) {
  console.log("User object:", user);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-slate-600">
        Logged in as <span className="font-medium">{user.role}</span>
      </p>

      {user.firstName && (
        <p className="text-slate-700">
          Welcome, <span className="font-medium">{user.firstName}</span>
        </p>
      )}

      {user.role === "ADMIN" && <AdminView />}
      {user.role === "PRINCIPAL" && <PrincipalView user={user} />}
      {user.role === "TEACHER" && <TeacherView user={user} />}
      {user.role === "PARENT" && <ParentView user={user} />}
      {user.role === "STUDENT" && <StudentView user={user} />}
    </div>
  );
}

// --- ADMIN: simple management + basic stats (hooks-safe) ---
// --- ADMIN: simple management + stats (forms moved above cards) ---
function AdminView() {
  const ROLES = ["ADMIN", "PRINCIPAL", "TEACHER", "PARENT", "STUDENT"];

  // Data
  const [users, setUsers] = React.useState([]);
  const [schools, setSchools] = React.useState([]);
  const [classes, setClasses] = React.useState([]);
  const [subjects, setSubjects] = React.useState([]);
  const [grades, setGrades] = React.useState([]);
  const [absences, setAbsences] = React.useState([]);

  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState("");
  const [msg, setMsg] = React.useState("");

  // Quick Add forms (moved up)
  const [f, setF] = React.useState({
    schoolName: "",
    schoolAddress: "",
    className: "",
    classGrade: 1,
    classYear: "2025/26",
    classSchoolId: "",
    subjectName: "",
    subjectSchoolId: "",
  });
  const setFv = (k, v) => setF((s) => ({ ...s, [k]: v }));

  // Users form
  const [newUser, setNewUser] = React.useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    role: "STUDENT",
    schoolId: "",
  });

  // Inline editing
  const [editUser, setEditUser] = React.useState(null);     // {id, role, schoolId}
  const [editSchool, setEditSchool] = React.useState(null); // {id, name, address}
  const [editClass, setEditClass] = React.useState(null);   // {id, name, gradeLevel, academicYear, schoolId}
  const [editSubject, setEditSubject] = React.useState(null);// {id, name, schoolId}

  // Filters (stats)
  const [filterSchoolId, setFilterSchoolId] = React.useState("");
  const [filterSubjectId, setFilterSubjectId] = React.useState("");

  // Lookups
  const schoolById = React.useMemo(
    () => Object.fromEntries(schools.map((s) => [s.id, s])),
    [schools]
  );

  async function refresh(kind) {
    try {
      if (!kind || kind === "users") setUsers(await api.listUsers());
      if (!kind || kind === "schools") setSchools(await api.listSchools());
      if (!kind || kind === "classes") setClasses(await api.listClasses());
      if (!kind || kind === "subjects") setSubjects(await api.listSubjects());
      if (!kind || kind === "grades") setGrades(await api.listGrades());
      if (!kind || kind === "absences") setAbsences(await api.listAbsences());
    } catch (e) {
      setErr(e.message);
    }
  }

  // Initial load
  React.useEffect(() => {
    setLoading(true);
    Promise.all([
      api.listUsers(),
      api.listSchools(),
      api.listClasses(),
      api.listSubjects(),
      api.listGrades(),
      api.listAbsences(),
    ])
      .then(([u, sch, cls, sub, gr, ab]) => {
        setUsers(u);
        setSchools(sch);
        setClasses(cls);
        setSubjects(sub);
        setGrades(gr);
        setAbsences(ab);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Helpers / derived
  const fullName = (u) =>
    `${u?.firstName ?? ""} ${u?.lastName ?? ""}`.trim() || `User #${u?.id}`;
  const gradeBuckets = [2, 3, 4, 5, 6];

  const filteredSubjects = React.useMemo(() => {
    const sid = filterSchoolId ? Number(filterSchoolId) : null;
    const subid = filterSubjectId ? Number(filterSubjectId) : null;
    return subjects.filter(
      (s) => (!sid || s.schoolId === sid) && (!subid || s.id === subid)
    );
  }, [subjects, filterSchoolId, filterSubjectId]);

  const filteredSubjectIds = React.useMemo(
    () => new Set(filteredSubjects.map((s) => s.id)),
    [filteredSubjects]
  );

  const gradeDistBySubject = React.useMemo(() => {
    const base = {};
    for (const s of filteredSubjects) {
      base[s.id] = {
        name: s.name,
        counts: { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
        total: 0,
        sum: 0,
        avg: 0,
      };
    }
    for (const g of grades) {
      if (!filteredSubjectIds.has(g.subjectId)) continue;
      const v = Number(g.value);
      if (gradeBuckets.includes(v)) {
        const b = base[g.subjectId];
        if (!b) continue;
        b.counts[v] += 1;
        b.total += 1;
        b.sum += v;
      }
    }
    Object.values(base).forEach(
      (b) => (b.avg = b.total ? Number((b.sum / b.total).toFixed(2)) : 0)
    );
    return base;
  }, [grades, filteredSubjects, filteredSubjectIds]);

  const gradeTotals = React.useMemo(() => {
    const t = { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, total: 0, sum: 0, avg: 0 };
    Object.values(gradeDistBySubject).forEach((b) => {
      gradeBuckets.forEach((k) => {
        t[k] += b.counts[k];
      });
      t.total += b.total;
      t.sum += b.sum;
    });
    t.avg = t.total ? Number((t.sum / t.total).toFixed(2)) : 0;
    return t;
  }, [gradeDistBySubject]);

  const absenceDist = React.useMemo(() => {
    const counts = { EXCUSED: 0, UNEXCUSED: 0 };
    for (const a of absences) {
      if (!filteredSubjectIds.has(a.subjectId)) continue;
      if (a.type === "EXCUSED") counts.EXCUSED++;
      else if (a.type === "UNEXCUSED") counts.UNEXCUSED++;
    }
    return counts;
  }, [absences, filteredSubjectIds]);

  const schoolOpts = React.useMemo(
    () => [{ id: "", name: "All schools" }, ...schools],
    [schools]
  );
  const subjectOpts = React.useMemo(() => {
    const sid = filterSchoolId ? Number(filterSchoolId) : null;
    const list = sid ? subjects.filter((s) => s.schoolId === sid) : subjects;
    return [{ id: "", name: "All subjects" }, ...list];
  }, [subjects, filterSchoolId]);

  // Early returns AFTER hooks
  if (loading) return <div className="p-4">Loading…</div>;
  if (err) return <div className="p-4 text-red-600">{err}</div>;

  // UI
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Administrator</h1>
      {msg && <div className="text-emerald-700 text-sm">{msg}</div>}

      {/* USERS (unchanged) */}
      <section className="bg-white border rounded-xl p-4">
        <h2 className="font-semibold mb-3">Users & Roles</h2>
        <div className="grid md:grid-cols-6 gap-2 mb-2">
          <input
            className="border rounded px-3 py-2"
            placeholder="Email"
            value={newUser.email}
            onChange={(e) =>
              setNewUser((s) => ({ ...s, email: e.target.value }))
            }
          />
          <input
            className="border rounded px-3 py-2"
            type="password"
            placeholder="Password"
            value={newUser.password}
            onChange={(e) =>
              setNewUser((s) => ({ ...s, password: e.target.value }))
            }
          />
          <input
            className="border rounded px-3 py-2"
            placeholder="First name"
            value={newUser.firstName}
            onChange={(e) =>
              setNewUser((s) => ({ ...s, firstName: e.target.value }))
            }
          />
          <input
            className="border rounded px-3 py-2"
            placeholder="Last name"
            value={newUser.lastName}
            onChange={(e) =>
              setNewUser((s) => ({ ...s, lastName: e.target.value }))
            }
          />
          <select
            className="border rounded px-3 py-2"
            value={newUser.role}
            onChange={(e) =>
              setNewUser((s) => ({ ...s, role: e.target.value }))
            }
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            className="border rounded px-3 py-2"
            value={newUser.schoolId}
            onChange={(e) =>
              setNewUser((s) => ({ ...s, schoolId: e.target.value }))
            }
          >
            <option value="">No school</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <button
          className="bg-blue-600 text-white rounded px-3 py-2"
          onClick={async () => {
            try {
              await api.createUser({
                email: newUser.email,
                password: newUser.password,
                firstName: newUser.firstName,
                lastName: newUser.lastName,
                role: newUser.role,
                schoolId: newUser.schoolId ? Number(newUser.schoolId) : undefined,
              });
              setNewUser({
                email: "",
                password: "",
                firstName: "",
                lastName: "",
                role: "STUDENT",
                schoolId: "",
              });
              await refresh("users");
              setMsg("User created");
              setErr("");
            } catch (e) {
              setErr(e.message);
            }
          }}
        >
          Create user
        </button>

        <div className="overflow-x-auto mt-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-2">Name</th>
                <th className="py-2 pr-2">Email</th>
                <th className="py-2 pr-2">Role</th>
                <th className="py-2 pr-2">School</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const editing = editUser?.id === u.id;
                return (
                  <tr key={u.id} className="border-b">
                    <td className="py-2 pr-2">{fullName(u)}</td>
                    <td className="py-2 pr-2">{u.email}</td>
                    <td className="py-2 pr-2">
                      {editing ? (
                        <select
                          className="border rounded px-2 py-1"
                          value={editUser.role}
                          onChange={(e) =>
                            setEditUser((s) => ({ ...s, role: e.target.value }))
                          }
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      ) : (
                        u.role
                      )}
                    </td>
                    <td className="py-2 pr-2">
                      {editing ? (
                        <select
                          className="border rounded px-2 py-1"
                          value={String(editUser.schoolId ?? "")}
                          onChange={(e) =>
                            setEditUser((s) => ({
                              ...s,
                              schoolId: e.target.value,
                            }))
                          }
                        >
                          <option value="">No school</option>
                          {schools.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        schoolById[u.schoolId]?.name ||
                        (u.schoolId ? `School #${u.schoolId}` : "—")
                      )}
                    </td>
                    <td className="py-2">
                      {editing ? (
                        <>
                          <button
                            className="px-2 py-1 rounded bg-emerald-600 text-white text-xs"
                            onClick={async () => {
                              try {
                                await api.updateUser(u.id, {
                                  role: editUser.role,
                                  schoolId: editUser.schoolId
                                    ? Number(editUser.schoolId)
                                    : null,
                                });
                                setEditUser(null);
                                await refresh("users");
                                setMsg("User updated");
                              } catch (e) {
                                setErr(e.message);
                              }
                            }}
                          >
                            Save
                          </button>
                          <button
                            className="px-2 py-1 rounded bg-slate-200 text-xs ml-2"
                            onClick={() => setEditUser(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="px-2 py-1 rounded bg-slate-200 text-xs"
                            onClick={() =>
                              setEditUser({
                                id: u.id,
                                role: u.role,
                                schoolId: u.schoolId ?? "",
                              })
                            }
                          >
                            Edit
                          </button>
                          <button
                            className="px-2 py-1 rounded bg-red-600 text-white text-xs ml-2"
                            onClick={async () => {
                              if (confirm("Delete user?")) {
                                await api.deleteUser(u.id);
                                await refresh("users");
                              }
                            }}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* QUICK ADD — forms moved above the cards */}
      <section className="bg-white border rounded-xl p-4">
        <h2 className="font-semibold mb-3">Quick Add</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {/* Add School */}
          <div>
            <h3 className="font-medium mb-2">School</h3>
            <div className="flex flex-col gap-2">
              <input
                className="border rounded px-3 py-2"
                placeholder="Name"
                value={f.schoolName}
                onChange={(e) => setFv("schoolName", e.target.value)}
              />
              <input
                className="border rounded px-3 py-2"
                placeholder="Address"
                value={f.schoolAddress}
                onChange={(e) => setFv("schoolAddress", e.target.value)}
              />
              <button
                className="bg-blue-600 text-white rounded px-3 py-2"
                onClick={async () => {
                  await api.createSchool({
                    name: f.schoolName,
                    address: f.schoolAddress,
                  });
                  setFv("schoolName", "");
                  setFv("schoolAddress", "");
                  refresh("schools");
                }}
              >
                Add school
              </button>
            </div>
          </div>

          {/* Add Class */}
          <div>
            <h3 className="font-medium mb-2">Class</h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                className="border rounded px-3 py-2"
                placeholder="Name"
                value={f.className}
                onChange={(e) => setFv("className", e.target.value)}
              />
              <input
                className="border rounded px-3 py-2"
                type="number"
                placeholder="Grade"
                value={f.classGrade}
                onChange={(e) => setFv("classGrade", Number(e.target.value))}
              />
              <input
                className="border rounded px-3 py-2 col-span-2"
                placeholder="Year"
                value={f.classYear}
                onChange={(e) => setFv("classYear", e.target.value)}
              />
              <select
                className="border rounded px-3 py-2 col-span-2"
                value={f.classSchoolId}
                onChange={(e) => setFv("classSchoolId", e.target.value)}
              >
                <option value="">School…</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                className="bg-blue-600 text-white rounded px-3 py-2 col-span-2"
                onClick={async () => {
                  await api.createClass({
                    name: f.className,
                    gradeLevel: Number(f.classGrade),
                    academicYear: f.classYear,
                    schoolId: Number(f.classSchoolId),
                  });
                  setFv("className", "");
                  refresh("classes");
                }}
              >
                Add class
              </button>
            </div>
          </div>

          {/* Add Subject */}
          <div>
            <h3 className="font-medium mb-2">Subject</h3>
            <div className="flex flex-col gap-2">
              <input
                className="border rounded px-3 py-2"
                placeholder="Name"
                value={f.subjectName}
                onChange={(e) => setFv("subjectName", e.target.value)}
              />
              <select
                className="border rounded px-3 py-2"
                value={f.subjectSchoolId}
                onChange={(e) => setFv("subjectSchoolId", e.target.value)}
              >
                <option value="">School…</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                className="bg-blue-600 text-white rounded px-3 py-2"
                onClick={async () => {
                  await api.createSubject({
                    name: f.subjectName,
                    schoolId: Number(f.subjectSchoolId),
                  });
                  setFv("subjectName", "");
                  refresh("subjects");
                }}
              >
                Add subject
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* LIST CARDS — read/edit/delete only (no create inside cards) */}
      <section className="grid md:grid-cols-3 gap-6">
        {/* Schools list */}
        <div className="bg-white border rounded-xl p-4">
          <h2 className="font-semibold mb-2">Schools</h2>
          <ul className="space-y-1 text-sm">
            {schools.map((s) => {
              const editing = editSchool?.id === s.id;
              return (
                <li
                  key={s.id}
                  className="border rounded p-2 flex items-center justify-between"
                >
                  {editing ? (
                    <div className="flex-1 grid grid-cols-2 gap-2 mr-2">
                      <input
                        className="border rounded px-2 py-1"
                        value={editSchool.name}
                        onChange={(e) =>
                          setEditSchool((v) => ({ ...v, name: e.target.value }))
                        }
                      />
                      <input
                        className="border rounded px-2 py-1"
                        value={editSchool.address}
                        onChange={(e) =>
                          setEditSchool((v) => ({
                            ...v,
                            address: e.target.value,
                          }))
                        }
                      />
                    </div>
                  ) : (
                    <span>
                      {s.name} —{" "}
                      <span className="text-slate-500">{s.address}</span>
                    </span>
                  )}
                  <div className="flex gap-2">
                    {editing ? (
                      <>
                        <button
                          className="px-2 py-1 rounded bg-emerald-600 text-white text-xs"
                          onClick={async () => {
                            await api.updateSchool(s.id, {
                              name: editSchool.name,
                              address: editSchool.address,
                            });
                            setEditSchool(null);
                            refresh("schools");
                          }}
                        >
                          Save
                        </button>
                        <button
                          className="px-2 py-1 rounded bg-slate-200 text-xs"
                          onClick={() => setEditSchool(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="px-2 py-1 rounded bg-slate-200 text-xs"
                          onClick={() => setEditSchool({ ...s })}
                        >
                          Edit
                        </button>
                        <button
                          className="px-2 py-1 rounded bg-red-600 text-white text-xs"
                          onClick={async () => {
                            if (confirm("Delete school?")) {
                              await api.deleteSchool(s.id);
                              refresh("schools");
                            }
                          }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Classes list */}
        <div className="bg-white border rounded-xl p-4">
          <h2 className="font-semibold mb-2">Classes</h2>
          <ul className="space-y-1 text-sm mt-1">
            {classes.map((c) => {
              const editing = editClass?.id === c.id;
              return (
                <li
                  key={c.id}
                  className="border rounded p-2 flex items-center justify-between"
                >
                  {editing ? (
                    <div className="grid grid-cols-4 gap-2 flex-1 mr-2">
                      <input
                        className="border rounded px-2 py-1"
                        value={editClass.name}
                        onChange={(e) =>
                          setEditClass((v) => ({ ...v, name: e.target.value }))
                        }
                      />
                      <input
                        className="border rounded px-2 py-1"
                        type="number"
                        value={editClass.gradeLevel}
                        onChange={(e) =>
                          setEditClass((v) => ({
                            ...v,
                            gradeLevel: Number(e.target.value),
                          }))
                        }
                      />
                      <input
                        className="border rounded px-2 py-1"
                        value={editClass.academicYear}
                        onChange={(e) =>
                          setEditClass((v) => ({
                            ...v,
                            academicYear: e.target.value,
                          }))
                        }
                      />
                      <select
                        className="border rounded px-2 py-1"
                        value={editClass.schoolId}
                        onChange={(e) =>
                          setEditClass((v) => ({
                            ...v,
                            schoolId: Number(e.target.value),
                          }))
                        }
                      >
                        {schools.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <span>
                      {c.name} • grade {c.gradeLevel} •{" "}
                      {schoolById[c.schoolId]?.name || `School #${c.schoolId}`}
                    </span>
                  )}
                  <div className="flex gap-2">
                    {editing ? (
                      <>
                        <button
                          className="px-2 py-1 rounded bg-emerald-600 text-white text-xs"
                          onClick={async () => {
                            await api.updateClass(c.id, {
                              name: editClass.name,
                              gradeLevel: editClass.gradeLevel,
                              academicYear: editClass.academicYear,
                              schoolId: Number(editClass.schoolId),
                            });
                            setEditClass(null);
                            refresh("classes");
                          }}
                        >
                          Save
                        </button>
                        <button
                          className="px-2 py-1 rounded bg-slate-200 text-xs"
                          onClick={() => setEditClass(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="px-2 py-1 rounded bg-slate-200 text-xs"
                          onClick={() => setEditClass({ ...c })}
                        >
                          Edit
                        </button>
                        <button
                          className="px-2 py-1 rounded bg-red-600 text-white text-xs"
                          onClick={async () => {
                            if (confirm("Delete class?")) {
                              await api.deleteClass(c.id);
                              refresh("classes");
                            }
                          }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Subjects list */}
        <div className="bg-white border rounded-xl p-4">
          <h2 className="font-semibold mb-2">Subjects</h2>
          <ul className="space-y-1 text-sm">
            {subjects.map((s) => {
              const editing = editSubject?.id === s.id;
              return (
                <li
                  key={s.id}
                  className="border rounded p-2 flex items-center justify-between"
                >
                  {editing ? (
                    <div className="grid grid-cols-2 gap-2 flex-1 mr-2">
                      <input
                        className="border rounded px-2 py-1"
                        value={editSubject.name}
                        onChange={(e) =>
                          setEditSubject((v) => ({ ...v, name: e.target.value }))
                        }
                      />
                      <select
                        className="border rounded px-2 py-1"
                        value={editSubject.schoolId}
                        onChange={(e) =>
                          setEditSubject((v) => ({
                            ...v,
                            schoolId: Number(e.target.value),
                          }))
                        }
                      >
                        {schools.map((sc) => (
                          <option key={sc.id} value={sc.id}>
                            {sc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <span>
                      {s.name} •{" "}
                      {schoolById[s.schoolId]?.name || `School #${s.schoolId}`}
                    </span>
                  )}
                  <div className="flex gap-2">
                    {editing ? (
                      <>
                        <button
                          className="px-2 py-1 rounded bg-emerald-600 text-white text-xs"
                          onClick={async () => {
                            await api.updateSubject(s.id, {
                              name: editSubject.name,
                              schoolId: Number(editSubject.schoolId),
                            });
                            setEditSubject(null);
                            refresh("subjects");
                          }}
                        >
                          Save
                        </button>
                        <button
                          className="px-2 py-1 rounded bg-slate-200 text-xs"
                          onClick={() => setEditSubject(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="px-2 py-1 rounded bg-slate-200 text-xs"
                          onClick={() => setEditSubject({ ...s })}
                        >
                          Edit
                        </button>
                        <button
                          className="px-2 py-1 rounded bg-red-600 text-white text-xs"
                          onClick={async () => {
                            if (confirm("Delete subject?")) {
                              await api.deleteSubject(s.id);
                              refresh("subjects");
                            }
                          }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* STATS */}
      <section className="bg-white border rounded-xl p-4">
        <h2 className="font-semibold mb-3">Statistics</h2>
        <div className="grid md:grid-cols-3 gap-2 mb-3">
          <select
            className="border rounded px-3 py-2"
            value={filterSchoolId}
            onChange={(e) => {
              setFilterSchoolId(e.target.value);
              setFilterSubjectId("");
            }}
          >
            {schoolOpts.map((s) => (
              <option key={s.id ?? "all"} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            className="border rounded px-3 py-2"
            value={filterSubjectId}
            onChange={(e) => setFilterSubjectId(e.target.value)}
          >
            {subjectOpts.map((s) => (
              <option key={s.id ?? "all"} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto mb-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-2">Subject</th>
                {gradeBuckets.map((v) => (
                  <th key={v} className="py-2 pr-2">
                    {v}
                  </th>
                ))}
                <th className="py-2 pr-2">Total</th>
                <th className="py-2">Avg</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubjects.map((s) => {
                const row =
                  gradeDistBySubject[s.id] || {
                    counts: { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
                    total: 0,
                    avg: 0,
                  };
                return (
                  <tr key={s.id} className="border-b">
                    <td className="py-2 pr-2">
                      {s.name}{" "}
                      <span className="text-slate-500">
                        ({schoolById[s.schoolId]?.name || `School #${s.schoolId}`})
                      </span>
                    </td>
                    {gradeBuckets.map((v) => (
                      <td key={v} className="py-2 pr-2">
                        {row.counts[v]}
                      </td>
                    ))}
                    <td className="py-2 pr-2">{row.total}</td>
                    <td className="py-2">{row.total ? row.avg : "-"}</td>
                  </tr>
                );
              })}
              {filteredSubjects.length === 0 && (
                <tr>
                  <td className="py-3 text-slate-500" colSpan={8}>
                    No subjects match the filter
                  </td>
                </tr>
              )}
              <tr className="font-medium">
                <td className="py-2 pr-2">TOTAL</td>
                {gradeBuckets.map((v) => (
                  <td key={v} className="py-2 pr-2">
                    {gradeTotals[v]}
                  </td>
                ))}
                <td className="py-2 pr-2">{gradeTotals.total}</td>
                <td className="py-2">{gradeTotals.total ? gradeTotals.avg : "-"}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="border rounded p-3">
            <h3 className="font-medium mb-2">Absences</h3>
            <ul className="list-disc pl-6 text-sm">
              <li>
                EXCUSED: <span className="font-medium">{absenceDist.EXCUSED}</span>
              </li>
              <li>
                UNEXCUSED:{" "}
                <span className="font-medium">{absenceDist.UNEXCUSED}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}





// --- PRINCIPAL: full school view + grade distributions + averages ---
function PrincipalView({ user }) {
  const schoolId = user?.schoolId ?? null;

  const [schoolName, setSchoolName] = React.useState("");
  const [subjects, setSubjects] = React.useState([]);
  const [assignments, setAssignments] = React.useState([]);
  const [enrollments, setEnrollments] = React.useState([]);
  const [parentLinks, setParentLinks] = React.useState([]);
  const [grades, setGrades] = React.useState([]);

  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState("");

  React.useEffect(() => {
    setLoading(true);
    Promise.all([
      api.listSchools(),
      api.listSubjects(),
      api.listAssignments(),
      api.listEnrollments(),
      api.listParentLinks(),
      api.listGrades(),
    ])
      .then(([schools, subs, asg, enr, pls, gr]) => {
        // Resolve school name
        const sch = schools.find((s) => s.id === schoolId);
        setSchoolName(
          sch?.name || (schoolId ? `School #${schoolId}` : "Unknown school")
        );

        // Filter everything to principal's school
        const subsSchool = subs.filter(
          (s) => !schoolId || s.schoolId === schoolId
        );

        const asgSchool = asg.filter(
          (a) =>
            (a.subject && a.subject.schoolId === schoolId) ||
            (a.class && a.class.schoolId === schoolId)
        );

        const enrSchool = enr.filter(
          (e) => e.class && e.class.schoolId === schoolId
        );

        const plsSchool = pls.filter(
          (p) => p.student && p.student.schoolId === schoolId
        );

        const subjectIds = new Set(subsSchool.map((s) => s.id));
        const grSchool = gr.filter((g) => subjectIds.has(g.subjectId));

        setSubjects(subsSchool);
        setAssignments(asgSchool);
        setEnrollments(enrSchool);
        setParentLinks(plsSchool);
        setGrades(grSchool);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [schoolId]);

  const nameOf = (u) =>
    u
      ? `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || `User #${u.id}`
      : "Unknown";

  // --- Derive Teachers / Students / Parents sets
  const teachers = React.useMemo(() => {
    const map = new Map();
    for (const a of assignments) {
      if (a.teacher) map.set(a.teacher.id, a.teacher);
      else if (a.teacherId) map.set(a.teacherId, { id: a.teacherId });
    }
    return Array.from(map.values());
  }, [assignments]);

  const students = React.useMemo(() => {
    const map = new Map();
    for (const e of enrollments) {
      const st = e.student || { id: e.studentId };
      map.set(st.id, st);
    }
    return Array.from(map.values());
  }, [enrollments]);

  const parents = React.useMemo(() => {
    const map = new Map();
    for (const p of parentLinks) {
      const pr = p.parent || { id: p.parentId };
      map.set(pr.id, pr);
    }
    return Array.from(map.values());
  }, [parentLinks]);

  // --- Grade distributions + averages
  const gradeBuckets = [2, 3, 4, 5, 6];

  const distBySubject = React.useMemo(() => {
    // { subjectId: { name, counts:{2..6}, total, sum, avg } }
    const base = {};
    for (const s of subjects) {
      base[s.id] = {
        name: s.name,
        counts: { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
        total: 0,
        sum: 0,
        avg: 0,
      };
    }
    for (const g of grades) {
      if (!base[g.subjectId]) continue;
      const v = Number(g.value);
      if (gradeBuckets.includes(v)) {
        base[g.subjectId].counts[v] += 1;
        base[g.subjectId].total += 1;
        base[g.subjectId].sum += v;
      }
    }
    for (const id in base) {
      const b = base[id];
      b.avg = b.total ? Number((b.sum / b.total).toFixed(2)) : 0;
    }
    return base;
  }, [subjects, grades]);

  const subjectIdsInSchool = React.useMemo(
    () => new Set(subjects.map((s) => s.id)),
    [subjects]
  );

  const distByTeacher = React.useMemo(() => {
    // { teacherId: { name, counts:{2..6}, total, sum, avg } }
    const base = {};
    for (const t of teachers) {
      base[t.id] = {
        name: nameOf(t),
        counts: { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
        total: 0,
        sum: 0,
        avg: 0,
      };
    }
    for (const g of grades) {
      if (!subjectIdsInSchool.has(g.subjectId)) continue;
      const tId = g.teacherId;
      if (!base[tId]) continue;
      const v = Number(g.value);
      if (gradeBuckets.includes(v)) {
        base[tId].counts[v] += 1;
        base[tId].total += 1;
        base[tId].sum += v;
      }
    }
    for (const id in base) {
      const b = base[id];
      b.avg = b.total ? Number((b.sum / b.total).toFixed(2)) : 0;
    }
    return base;
  }, [teachers, grades, subjectIdsInSchool]);

  if (!schoolId) {
    return (
      <div className="bg-white border rounded-xl p-4">
        This principal account is not linked to a school yet (no{" "}
        <code>schoolId</code>).
      </div>
    );
  }

  if (loading) return <div className="p-4">Loading…</div>;
  if (err) return <div className="p-4 text-red-600">{err}</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Principal Dashboard</h1>
      <p className="text-slate-600">
        School: <span className="font-medium">{schoolName}</span>
      </p>

      {/* Subjects */}
      <div className="bg-white border rounded-xl p-4">
        <h2 className="font-semibold mb-2">Subjects ({subjects.length})</h2>
        <ul className="list-disc pl-6 text-sm">
          {subjects.map((s) => (
            <li key={s.id}>
              {s.name} <span className="text-slate-500">(id: {s.id})</span>
            </li>
          ))}
          {subjects.length === 0 && (
            <li className="text-slate-500">No subjects yet</li>
          )}
        </ul>
      </div>

      {/* Teachers / Students / Parents */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-white border rounded-xl p-4">
          <h2 className="font-semibold mb-2">Teachers ({teachers.length})</h2>
          <ul className="list-disc pl-6 text-sm">
            {teachers.map((t) => (
              <li key={t.id}>
                {nameOf(t)} <span className="text-slate-500">(id: {t.id})</span>
              </li>
            ))}
            {teachers.length === 0 && (
              <li className="text-slate-500">No teachers found</li>
            )}
          </ul>
        </div>
        <div className="bg-white border rounded-xl p-4">
          <h2 className="font-semibold mb-2">Students ({students.length})</h2>
          <ul className="list-disc pl-6 text-sm">
            {students.map((s) => (
              <li key={s.id}>
                {nameOf(s)} <span className="text-slate-500">(id: {s.id})</span>
              </li>
            ))}
            {students.length === 0 && (
              <li className="text-slate-500">No students enrolled</li>
            )}
          </ul>
        </div>
        <div className="bg-white border rounded-xl p-4">
          <h2 className="font-semibold mb-2">Parents ({parents.length})</h2>
          <ul className="list-disc pl-6 text-sm">
            {parents.map((p) => (
              <li key={p.id}>
                {nameOf(p)} <span className="text-slate-500">(id: {p.id})</span>
              </li>
            ))}
            {parents.length === 0 && (
              <li className="text-slate-500">No parent links</li>
            )}
          </ul>
        </div>
      </div>

      {/* Grade distribution: by Subject (with Avg) */}
      <div className="bg-white border rounded-xl p-4">
        <h2 className="font-semibold mb-3">Grade Distribution by Subject</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-2">Subject</th>
                {gradeBuckets.map((v) => (
                  <th key={v} className="py-2 pr-2">
                    {v}
                  </th>
                ))}
                <th className="py-2 pr-2">Total</th>
                <th className="py-2">Avg</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((s) => {
                const row = distBySubject[s.id] || {
                  counts: { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
                  total: 0,
                  avg: 0,
                };
                return (
                  <tr key={s.id} className="border-b">
                    <td className="py-2 pr-2">{s.name}</td>
                    {gradeBuckets.map((v) => (
                      <td key={v} className="py-2 pr-2">
                        {row.counts[v]}
                      </td>
                    ))}
                    <td className="py-2 pr-2">{row.total}</td>
                    <td className="py-2">{row.total ? row.avg : "-"}</td>
                  </tr>
                );
              })}
              {subjects.length === 0 && (
                <tr>
                  <td className="py-3 text-slate-500" colSpan={8}>
                    No data
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grade distribution: by Teacher (with Avg) */}
      <div className="bg-white border rounded-xl p-4">
        <h2 className="font-semibold mb-3">Grade Distribution by Teacher</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-2">Teacher</th>
                {gradeBuckets.map((v) => (
                  <th key={v} className="py-2 pr-2">
                    {v}
                  </th>
                ))}
                <th className="py-2 pr-2">Total</th>
                <th className="py-2">Avg</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map((t) => {
                const row = distByTeacher[t.id] || {
                  counts: { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
                  total: 0,
                  avg: 0,
                };
                return (
                  <tr key={t.id} className="border-b">
                    <td className="py-2 pr-2">{nameOf(t)}</td>
                    {gradeBuckets.map((v) => (
                      <td key={v} className="py-2 pr-2">
                        {row.counts[v]}
                      </td>
                    ))}
                    <td className="py-2 pr-2">{row.total}</td>
                    <td className="py-2">{row.total ? row.avg : "-"}</td>
                  </tr>
                );
              })}
              {teachers.length === 0 && (
                <tr>
                  <td className="py-3 text-slate-500" colSpan={8}>
                    No data
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// --- TEACHER: classes -> students -> grades & absences, with select-based Quick Add ---
function TeacherView({ user }) {
  const [assignments, setAssignments] = React.useState([]);
  const [enrollments, setEnrollments] = React.useState([]);
  const [grades, setGrades] = React.useState([]);
  const [absences, setAbsences] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState("");
  const [msg, setMsg] = React.useState("");

  // ---- load everything needed ----
  React.useEffect(() => {
    setLoading(true);
    Promise.all([
      api.listAssignments(),
      api.listEnrollments(),
      api.listGrades(),
      api.listAbsences(),
    ])
      .then(([as, en, gs, ab]) => {
        setAssignments(as.filter((a) => a.teacherId === user.id)); // only my assignments
        setEnrollments(en);
        setGrades(gs);
        setAbsences(ab);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [user.id]);

  // ---- derived maps/lists for selects ----
  const classesTaught = React.useMemo(() => {
    const map = new Map();
    for (const a of assignments) {
      map.set(
        a.classId,
        a.class || { id: a.classId, name: `Class #${a.classId}` }
      );
    }
    return Array.from(map.values());
  }, [assignments]);

  const subjectsByClass = React.useMemo(() => {
    const out = {};
    for (const a of assignments) {
      (out[a.classId] ||= new Map()).set(
        a.subjectId,
        a.subject || { id: a.subjectId, name: `Subject #${a.subjectId}` }
      );
    }
    Object.keys(out).forEach(
      (cid) => (out[cid] = Array.from(out[cid].values()))
    );
    return out;
  }, [assignments]);

  const studentsByClass = React.useMemo(() => {
    const out = {};
    for (const en of enrollments) {
      const s = en.student || { id: en.studentId, firstName: "", lastName: "" };
      (out[en.classId] ||= new Map()).set(s.id, s);
    }
    Object.keys(out).forEach(
      (cid) => (out[cid] = Array.from(out[cid].values()))
    );
    return out;
  }, [enrollments]);

  // ---- selection state for Quick Add ----
  const [selClassId, setSelClassId] = React.useState("");
  const [selSubjectId, setSelSubjectId] = React.useState("");
  const [selStudentId, setSelStudentId] = React.useState("");
  const [gradeValue, setGradeValue] = React.useState(6);
  const [absenceType, setAbsenceType] = React.useState("EXCUSED");
  const quickAddRef = React.useRef(null);

  React.useEffect(() => {
    // reset subject & student when class changes
    setSelSubjectId("");
    setSelStudentId("");
  }, [selClassId]);

  const subjectOpts = selClassId
    ? subjectsByClass[Number(selClassId)] || []
    : [];
  const studentOpts = selClassId
    ? studentsByClass[Number(selClassId)] || []
    : [];

  const fullName = (st) =>
    `${st.firstName ?? ""} ${st.lastName ?? ""}`.trim() || `Student #${st.id}`;

  // ---- utilities for existing data ----
  function getGrades(studentId, subjectId) {
    return grades.filter(
      (g) =>
        g.studentId === studentId &&
        g.subjectId === subjectId &&
        g.teacherId === user.id
    );
  }
  function getAbsences(studentId, subjectId) {
    return absences.filter(
      (a) =>
        a.studentId === studentId &&
        a.subjectId === subjectId &&
        a.teacherId === user.id
    );
  }

  async function refreshGrades() {
    const gs = await api.listGrades();
    setGrades(gs);
  }
  async function refreshAbsences() {
    const ab = await api.listAbsences();
    setAbsences(ab);
  }

  async function submitAddGrade(e) {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      await api.createGrade({
        studentId: Number(selStudentId),
        subjectId: Number(selSubjectId),
        teacherId: user.id,
        value: Number(gradeValue),
      });
      setMsg("Grade saved");
      await refreshGrades();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function submitAddAbsence(e) {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      await api.createAbsence({
        studentId: Number(selStudentId),
        subjectId: Number(selSubjectId),
        teacherId: user.id,
        type: absenceType,
      });
      setMsg("Absence saved");
      await refreshAbsences();
    } catch (e) {
      setErr(e.message);
    }
  }

  function prefillQuickAdd(classId, subjectId, studentId) {
    setSelClassId(String(classId));
    // set subject & student after class state applies
    setTimeout(() => {
      setSelSubjectId(String(subjectId));
      setSelStudentId(String(studentId));
      quickAddRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 0);
  }

  // ---- group for display: class -> subjects + students ----
  const grouped = React.useMemo(() => {
    const by = {};
    for (const a of assignments) {
      const cid = a.classId;
      if (!by[cid]) {
        by[cid] = {
          classInfo: a.class || { id: cid, name: `Class #${cid}` },
          subjects: new Map(),
          students: [],
        };
      }
      by[cid].subjects.set(
        a.subjectId,
        a.subject?.name || `Subject #${a.subjectId}`
      );
    }
    Object.keys(by).forEach((cid) => {
      const studs = enrollments
        .filter((en) => en.classId === Number(cid))
        .map(
          (en) =>
            en.student || { id: en.studentId, firstName: "", lastName: "" }
        );
      const uniq = new Map(studs.map((s) => [s.id, s]));
      by[cid].students = Array.from(uniq.values());
    });
    return by;
  }, [assignments, enrollments]);

  if (loading) return <div className="p-4">Loading…</div>;

  const classIds = Object.keys(grouped);

  return (
    <div className="space-y-6">
      {/* ---- Quick Add (select-driven) ---- */}
      <div ref={quickAddRef} className="bg-white border rounded-xl p-4">
        <h2 className="font-semibold mb-2">Quick Add</h2>
        {err && <div className="text-red-600 text-sm mb-2">{err}</div>}
        {msg && <div className="text-emerald-600 text-sm mb-2">{msg}</div>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-3">
          <select
            className="border rounded px-3 py-2"
            value={selClassId}
            onChange={(e) => setSelClassId(e.target.value)}
          >
            <option value="">Select class…</option>
            {classesTaught.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name || `Class #${c.id}`}
              </option>
            ))}
          </select>

          <select
            className="border rounded px-3 py-2"
            value={selSubjectId}
            onChange={(e) => setSelSubjectId(e.target.value)}
            disabled={!selClassId}
          >
            <option value="">Select subject…</option>
            {(subjectOpts || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name || `Subject #${s.id}`}
              </option>
            ))}
          </select>

          <select
            className="border rounded px-3 py-2"
            value={selStudentId}
            onChange={(e) => setSelStudentId(e.target.value)}
            disabled={!selClassId}
          >
            <option value="">Select student…</option>
            {(studentOpts || []).map((st) => (
              <option key={st.id} value={st.id}>
                {fullName(st)}
              </option>
            ))}
          </select>
        </div>

        <form
          className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2"
          onSubmit={submitAddGrade}
        >
          <input
            className="border rounded px-3 py-2"
            type="number"
            min={2}
            max={6}
            value={gradeValue}
            onChange={(e) => setGradeValue(e.target.value)}
            placeholder="Value (2..6)"
            disabled={!selStudentId || !selSubjectId}
          />
          <button
            className="bg-blue-600 text-white rounded px-3 py-2"
            disabled={!selStudentId || !selSubjectId}
          >
            Add Grade
          </button>
        </form>

        <form
          className="grid grid-cols-1 md:grid-cols-4 gap-2"
          onSubmit={submitAddAbsence}
        >
          <select
            className="border rounded px-3 py-2"
            value={absenceType}
            onChange={(e) => setAbsenceType(e.target.value)}
            disabled={!selStudentId || !selSubjectId}
          >
            <option value="EXCUSED">EXCUSED</option>
            <option value="UNEXCUSED">UNEXCUSED</option>
          </select>
          <button
            className="bg-blue-600 text-white rounded px-3 py-2"
            disabled={!selStudentId || !selSubjectId}
          >
            Add Absence
          </button>
        </form>
      </div>

      {/* ---- Classes -> Students -> per-subject data ---- */}
      {classIds.length === 0 && (
        <div className="bg-white border rounded-xl p-4">
          You have no teaching assignments yet.
        </div>
      )}

      {classIds.map((cid) => {
        const bucket = grouped[cid];
        const subjectEntries = Array.from(bucket.subjects.entries()); // [ [subjectId, subjectName], ... ]
        return (
          <div key={cid} className="bg-white border rounded-xl p-4">
            <h2 className="text-lg font-semibold mb-1">
              {bucket.classInfo.name || `Class #${cid}`}
            </h2>
            <p className="text-sm text-slate-600 mb-3">
              Your subject{subjectEntries.length > 1 ? "s" : ""}:{" "}
              {subjectEntries.map(([, name]) => name).join(", ")}
            </p>

            {bucket.students.length === 0 ? (
              <p className="text-sm text-slate-500">
                No students enrolled yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {bucket.students.map((st) => (
                  <li key={st.id} className="border rounded-lg p-3">
                    <div className="font-medium mb-2">{fullName(st)}</div>

                    <div className="grid md:grid-cols-2 gap-3">
                      {subjectEntries.map(([subjectId, subjectName]) => {
                        const gs = getGrades(st.id, Number(subjectId));
                        const ab = getAbsences(st.id, Number(subjectId));
                        const excused = ab.filter(
                          (x) => x.type === "EXCUSED"
                        ).length;
                        const unexcused = ab.filter(
                          (x) => x.type === "UNEXCUSED"
                        ).length;

                        return (
                          <div
                            key={subjectId}
                            className="bg-slate-50 rounded p-2"
                          >
                            <div className="text-sm font-semibold mb-1">
                              {subjectName}
                            </div>
                            <div className="text-sm mb-1">
                              <span className="text-slate-600">Grades:</span>{" "}
                              {gs.length ? (
                                gs.map((x) => x.value).join(", ")
                              ) : (
                                <span className="text-slate-500">none</span>
                              )}
                            </div>
                            <div className="text-sm mb-2">
                              <span className="text-slate-600">Absences:</span>{" "}
                              {excused + unexcused ? (
                                <>
                                  EXC {excused} • UNX {unexcused}
                                </>
                              ) : (
                                <span className="text-slate-500">none</span>
                              )}
                            </div>

                            {/* Inline quick actions: prefill & scroll to Quick Add */}
                            <div className="flex gap-2">
                              <button
                                className="px-2 py-1 rounded bg-blue-600 text-white text-xs"
                                onClick={() =>
                                  prefillQuickAdd(cid, subjectId, st.id)
                                }
                              >
                                Add grade
                              </button>
                              <button
                                className="px-2 py-1 rounded bg-slate-700 text-white text-xs"
                                onClick={() => {
                                  prefillQuickAdd(cid, subjectId, st.id);
                                  setAbsenceType("EXCUSED");
                                }}
                              >
                                Add absence
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

// --- PARENT: show kid(s) grades/absences ---
function ParentView({ user }) {
  const [links, setLinks] = useState([]);
  const [grades, setGrades] = useState([]);
  const [absences, setAbsences] = useState([]);
  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    api
      .listParentLinks()
      .then((l) => setLinks(l.filter((x) => x.parentId === user.id)));
    api.listSubjects().then(setSubjects); // fallback map if grade/absence doesn't include subject
  }, [user.id]);

  useEffect(() => {
    if (!links.length) {
      setGrades([]);
      setAbsences([]);
      return;
    }
    (async () => {
      const childIds = Array.from(new Set(links.map((l) => l.studentId)));
      const gs = (
        await Promise.all(childIds.map((id) => api.listGrades(id)))
      ).flat();
      const as = (
        await Promise.all(childIds.map((id) => api.listAbsences(id)))
      ).flat();
      setGrades(gs);
      setAbsences(as);
    })();
  }, [links]);

  // Helper maps
  const subjMap = Object.fromEntries(
    subjects.map((s) => [String(s.id), s.name])
  );
  const subjectName = (item) =>
    item?.subject?.name ||
    subjMap[String(item.subjectId)] ||
    `Subject #${item.subjectId}`;

  // Unique children (prefer names from link.student if present)
  const children = Array.from(
    new Map(
      links.map((l) => {
        const fullName = l.student
          ? `${l.student.firstName ?? ""} ${l.student.lastName ?? ""}`.trim() ||
            `Student #${l.studentId}`
          : `Student #${l.studentId}`;
        return [l.studentId, { id: l.studentId, name: fullName }];
      })
    ).values()
  );

  // Group data by child
  const gradesByChild = grades.reduce((acc, g) => {
    (acc[g.studentId] ||= []).push(g);
    return acc;
  }, {});
  const absByChild = absences.reduce((acc, a) => {
    (acc[a.studentId] ||= []).push(a);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {children.length === 0 && (
        <div className="bg-white border rounded-xl p-4">
          No linked students yet.
        </div>
      )}
      {children.map((child) => (
        <div key={child.id} className="bg-white border rounded-xl p-4">
          <h2 className="font-semibold mb-3">{child.name}</h2>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-medium mb-2">Grades</h3>
              <ul className="list-disc pl-6 text-sm">
                {(gradesByChild[child.id] || []).map((g) => (
                  <li key={g.id}>
                    {subjectName(g)} •{" "}
                    <span className="font-medium">{g.value}</span>
                  </li>
                ))}
                {(gradesByChild[child.id] || []).length === 0 && (
                  <li className="text-slate-500">No grades yet</li>
                )}
              </ul>
            </div>

            <div>
              <h3 className="font-medium mb-2">Absences</h3>
              <ul className="list-disc pl-6 text-sm">
                {(absByChild[child.id] || []).map((a) => (
                  <li key={a.id}>
                    {subjectName(a)} •{" "}
                    <span className="font-medium">{a.type}</span>
                  </li>
                ))}
                {(absByChild[child.id] || []).length === 0 && (
                  <li className="text-slate-500">No absences yet</li>
                )}
              </ul>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-500">Student ID: {child.id}</p>
        </div>
      ))}
    </div>
  );
}

// --- STUDENT: show own data ---
function StudentView({ user }) {
  const [grades, setGrades] = useState([]);
  const [absences, setAbsences] = useState([]);
  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    api.listGrades(user.id).then(setGrades);
    api.listAbsences(user.id).then(setAbsences);
    api.listSubjects().then(setSubjects); // for name lookup fallback
  }, [user.id]);

  // Build a quick id->name map (fallback if backend doesn't include subject object)
  const subjMap = Object.fromEntries(
    subjects.map((s) => [String(s.id), s.name])
  );
  const subjectName = (item) =>
    item?.subject?.name ||
    subjMap[String(item.subjectId)] ||
    `Subject #${item.subjectId}`;

  return (
    <div className="space-y-6">
      <div className="bg-white border rounded-xl p-4">
        <h2 className="font-semibold mb-2">My Grades</h2>
        <ul className="list-disc pl-6 text-sm">
          {grades.map((g) => (
            <li key={g.id}>
              {subjectName(g)} • {g.value}
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-white border rounded-xl p-4">
        <h2 className="font-semibold mb-2">My Absences</h2>
        <ul className="list-disc pl-6 text-sm">
          {absences.map((a) => (
            <li key={a.id}>
              {subjectName(a)} • {a.type}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function SimpleList({ title, items, fmt }) {
  return (
    <div className="bg-white border rounded-xl p-4">
      <h2 className="font-semibold mb-2">{title}</h2>
      <ul className="list-disc pl-6 text-sm">
        {items.map((i) => (
          <li key={i.id}>{fmt(i)}</li>
        ))}
      </ul>
    </div>
  );
}
