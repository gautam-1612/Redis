import { Router } from "express";
import * as productController from "../controllers/product.controller.js";
import { productsRateLimiter } from "../middleware/rateLimit.middleware.js";

const router = Router();

router.use(productsRateLimiter);

router.get("/", productController.getProducts);
router.get("/:id", productController.getProductById);
router.post("/", productController.createProduct);
router.patch("/:id", productController.updateProduct);

export default router;
