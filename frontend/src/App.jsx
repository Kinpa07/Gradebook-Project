import React, { useEffect, useState } from "react";
import { Routes, Route, Link, Navigate, useNavigate } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import { api } from "./api.js";

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .me()
      .then(({ user }) => setUser(user || null))
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    await api.logout();
    setUser(null);
  }

  if (loading) return <div className="p-6">Loading…</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between px-4 py-3 border-b bg-white">
        <Link to="/" className="font-semibold">
          GradeBook
        </Link>
        <nav className="flex gap-2 text-sm"></nav>
        <div>
          {user ? (
            <button className="px-3 py-2 rounded bg-slate-200" onClick={logout}>
              Logout
            </button>
          ) : (
            <div className="flex gap-2">
              <Link className="px-3 py-2 rounded bg-slate-200" to="/login">
                Login
              </Link>
              <Link className="px-3 py-2 rounded bg-slate-200" to="/register">
                Register
              </Link>
            </div>
          )}
        </div>
      </header>

      <main className="p-4 max-w-3xl mx-auto">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<Login setUser={setUser} />} />
          <Route path="/register" element={<Register setUser={setUser} />} />
          <Route
            path="/dashboard"
            element={
              user ? (
                <Dashboard user={user} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route path="*" element={<div>Not found</div>} />
        </Routes>
      </main>
    </div>
  );
}
