import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  listSchools,
  createSchool,
  updateSchool,
  deleteSchool,
} from "../controllers/schoolController.js";

const router = Router();

router.use(requireAuth);
router.get("/", listSchools);
router.post("/", requireRole(["ADMIN"]), createSchool);
router.put("/:id", requireRole(["ADMIN"]), updateSchool);
router.delete("/:id", requireRole(["ADMIN"]), deleteSchool);

export default router;
