import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  listAbsences,
  createAbsence,
  deleteAbsence,
  absenceStats,
} from "../controllers/absenceController.js";

const router = Router();
router.use(requireAuth);
router.get("/", listAbsences);
router.get("/stats", requireRole(["ADMIN", "PRINCIPAL"]), absenceStats);
router.post("/", requireRole(["TEACHER", "ADMIN", "PRINCIPAL"]), createAbsence);
router.delete(
  "/:id",
  requireRole(["TEACHER", "ADMIN", "PRINCIPAL"]),
  deleteAbsence
);

export default router;
