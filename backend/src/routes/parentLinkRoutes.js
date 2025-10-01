import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  listParentLinks,
  createParentLink,
  deleteParentLink,
} from "../controllers/parentLinkController.js";

const router = Router();
router.use(requireAuth);
router.get("/", listParentLinks);
router.post("/", requireRole(["ADMIN", "PRINCIPAL"]), createParentLink);
router.delete("/:id", requireRole(["ADMIN", "PRINCIPAL"]), deleteParentLink);

export default router;
