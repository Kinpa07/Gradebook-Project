import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  listAssignments,
  createAssignment,
  deleteAssignment,
} from "../controllers/assignmentController.js";

const router = Router();
router.use(requireAuth);
router.get("/", listAssignments);
router.post("/", requireRole(["ADMIN", "PRINCIPAL"]), createAssignment);
router.delete("/:id", requireRole(["ADMIN", "PRINCIPAL"]), deleteAssignment);

export default router;
