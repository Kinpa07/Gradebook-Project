import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  listGrades,
  createGrade,
  updateGrade,
  deleteGrade,
  gradeStats,
} from "../controllers/gradeController.js";

const router = Router();
router.use(requireAuth);
router.get("/", listGrades);
router.get("/stats", requireRole(["ADMIN", "PRINCIPAL"]), gradeStats);
router.post("/", requireRole(["TEACHER", "ADMIN", "PRINCIPAL"]), createGrade);
router.put("/:id", requireRole(["TEACHER", "ADMIN", "PRINCIPAL"]), updateGrade);
router.delete(
  "/:id",
  requireRole(["TEACHER", "ADMIN", "PRINCIPAL"]),
  deleteGrade
);

export default router;
