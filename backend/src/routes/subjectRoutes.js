import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  listSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
} from "../controllers/subjectController.js";

const router = Router();
router.use(requireAuth);
router.get("/", listSubjects);
router.post("/", requireRole(["ADMIN", "PRINCIPAL"]), createSubject);
router.put("/:id", requireRole(["ADMIN", "PRINCIPAL"]), updateSubject);
router.delete("/:id", requireRole(["ADMIN", "PRINCIPAL"]), deleteSubject);

export default router;
