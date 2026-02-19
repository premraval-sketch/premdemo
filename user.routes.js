import { Router } from "express";
import { upload } from "../middleware/multer.middleware.js";
import {
  loginUser,
  logoutUser,
  registerUser,
  viewapplicants,
  showjobs,
  deleteuser,
  applyjob,
  appliedto,
  userupdate,
  admindashboard,
} from "../controller/user.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
const router = Router();

router
  .route("/register")
  .post(upload.fields([{ name: "resume", maxCount: 1 }]), registerUser);

router.route("/login").post(loginUser);

router.route("/logout").post(verifyJWT, logoutUser);

router.route("/profile").get(verifyJWT, viewapplicants);

router.route("/showjobs").get(verifyJWT, showjobs);

router.route("/deleteusers").delete(verifyJWT, deleteuser);

router.route("/applyjobs").post(verifyJWT, applyjob);

router.route("/appliedto").get(verifyJWT, appliedto);

router.route("/profileupdate").put(verifyJWT, userupdate);

router.route("/dashboard/:dash").get(verifyJWT, admindashboard);

export default router;
