import { Router } from "express";
import productRoutes from "./product.routes.js";
import notificationRoutes from "./notification.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ success: true, message: "Server is running", data: { status: "ok" } });
});

router.use("/products", productRoutes);
router.use("/notifications", notificationRoutes);

export default router;
