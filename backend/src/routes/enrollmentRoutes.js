import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  listEnrollments,
  createEnrollment,
  deleteEnrollment,
} from "../controllers/enrollmentController.js";

const router = Router();
router.use(requireAuth);
router.get("/", listEnrollments);
router.post("/", requireRole(["ADMIN", "PRINCIPAL"]), createEnrollment);
router.delete("/:id", requireRole(["ADMIN", "PRINCIPAL"]), deleteEnrollment);

export default router;
