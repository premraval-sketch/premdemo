import { Router } from "express";
import {
  addjobs,
  deleteJob,
  updateJobTitle,
  viewjobs,
} from "../controller/job.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
const router = Router();

router.route("/addjob").post(verifyJWT, addjobs);
router.route("/viewjob").get(verifyJWT, viewjobs);
router.route("/updateTitle").put(verifyJWT, updateJobTitle);
router.route("/deletejob/:title").delete(verifyJWT, deleteJob);

export default router;
