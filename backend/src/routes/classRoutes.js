import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  listClasses,
  createClass,
  updateClass,
  deleteClass,
} from "../controllers/classController.js";

const router = Router();
router.use(requireAuth);
router.get("/", listClasses);
router.post("/", requireRole(["ADMIN", "PRINCIPAL"]), createClass);
router.put("/:id", requireRole(["ADMIN", "PRINCIPAL"]), updateClass);
router.delete("/:id", requireRole(["ADMIN", "PRINCIPAL"]), deleteClass);

export default router;
