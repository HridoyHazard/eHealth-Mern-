import path from "path";
import express from "express";
import dotenv from "dotenv";
dotenv.config();
import cookieParser from "cookie-parser";
import medicineRoutes from "./routes/medicineRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import bloodRoutes from "./routes/bloodRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import orgRoutes from "./routes/orgRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";
import inviteRoutes from "./routes/inviteRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";

const __dirname = path.resolve();

const app = express();

app.disable("x-powered-by");
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

// Basic security headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

app.use("/api/meds", medicineRoutes);
app.use("/api/users", userRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/bloods", bloodRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/orgs", orgRoutes);
app.use("/api/workspace", workspaceRoutes);
app.use("/api/invites", inviteRoutes);

app.get("/api/config/paypal", (req, res) =>
  res.send({ clientId: process.env.PAYPAL_CLIENT_ID || "" })
);

app.get("/api/config/chat", (req, res) =>
  res.send({ projectId: process.env.CHAT_ENGINE_PROJECT_ID || "" })
);

// Serve uploaded images (local disk in both dev and production)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "frontend", "build")));
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api/")) return notFound(req, res);
    res.sendFile(path.resolve(__dirname, "frontend", "build", "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.send("eHealth API is running...");
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;
