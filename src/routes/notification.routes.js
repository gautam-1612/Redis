import { Router } from "express";
import { publishNotificationController } from "../controllers/notification.controllers";

const router = Router();

router.post("/", publishNotificationController);

export default router;