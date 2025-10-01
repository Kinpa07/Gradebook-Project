import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api.js";

const ROLES = ["ADMIN", "PRINCIPAL", "TEACHER", "PARENT", "STUDENT"];

export default function Register({ setUser }) {
  const nav = useNavigate();
  const [f, setF] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    role: "STUDENT",
    schoolId: "",
  });
  const [error, setError] = useState("");

  function set(k, v) {
    setF((s) => ({ ...s, [k]: v }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const payload = {
        ...f,
        schoolId: f.schoolId ? Number(f.schoolId) : undefined,
      };
      const { user } = await api.register(payload);
      setUser(user);
      nav("/dashboard");
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="max-w-sm mx-auto">
      <h1 className="text-xl font-semibold mb-3">Register</h1>
      {error && <div className="text-red-600 text-sm mb-2">{error}</div>}
      <form className="space-y-2" onSubmit={onSubmit}>
        <input
          className="w-full border rounded px-3 py-2"
          placeholder="Email"
          value={f.email}
          onChange={(e) => set("email", e.target.value)}
        />
        <input
          className="w-full border rounded px-3 py-2"
          type="password"
          placeholder="Password"
          value={f.password}
          onChange={(e) => set("password", e.target.value)}
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            className="border rounded px-3 py-2"
            placeholder="First name"
            value={f.firstName}
            onChange={(e) => set("firstName", e.target.value)}
          />
          <input
            className="border rounded px-3 py-2"
            placeholder="Last name"
            value={f.lastName}
            onChange={(e) => set("lastName", e.target.value)}
          />
        </div>
        <select
          className="w-full border rounded px-3 py-2"
          value={f.role}
          onChange={(e) => set("role", e.target.value)}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <input
          className="w-full border rounded px-3 py-2"
          placeholder="School ID (optional)"
          value={f.schoolId}
          onChange={(e) => set("schoolId", e.target.value)}
        />
        <button className="w-full bg-blue-600 text-white rounded py-2">
          Create account
        </button>
      </form>
      <p className="text-sm text-slate-600 mt-2">
        Have an account?{" "}
        <Link className="underline" to="/login">
          Login
        </Link>
      </p>
    </div>
  );
}
