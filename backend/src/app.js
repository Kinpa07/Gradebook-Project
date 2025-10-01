import express from "express";
import morgan from "morgan";
import cors from "cors";
import dotenv from "dotenv";
import { sessionMiddleware } from "./config/session.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import schoolRoutes from "./routes/schoolRoutes.js";
import classRoutes from "./routes/classRoutes.js";
import subjectRoutes from "./routes/subjectRoutes.js";
import enrollmentRoutes from "./routes/enrollmentRoutes.js";
import assignmentRoutes from "./routes/assignmentRoutes.js";
import parentLinkRoutes from "./routes/parentLinkRoutes.js";
import gradeRoutes from "./routes/gradeRoutes.js";
import absenceRoutes from "./routes/absenceRoutes.js";

dotenv.config();

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(morgan("dev"));
app.use(sessionMiddleware());

app.get("/", (req, res) => res.json({ ok: true, app: "GradeBook API" }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/schools", schoolRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/parent-links", parentLinkRoutes);
app.use("/api/grades", gradeRoutes);
app.use("/api/absences", absenceRoutes);

// 404
app.use((req, res) => res.status(404).json({ error: "Not found" }));

// Error handler 
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

export default app;
