import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";

const app = express();
const httpServer = createServer(app);

const allowedOrigin = process.env.CLIENT_URL || "*";

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigin,
    methods: ["GET", "POST", "PATCH"]
  }
});

app.use(cors({ origin: allowedOrigin }));
app.use(express.json());

let orders = [
  {
    id: 1,
    customer: "Ali Khan",
    status: "Preparing",
    timestamp: "2026-11-15 09:00:00",
    items: ["Chicken Burger", "Fries", "Cola"],
    total: 1250,
    history: [
      { status: "Pending", time: "2026-11-15 08:50:00", note: "Order received" },
      { status: "Preparing", time: "2026-11-15 09:00:00", note: "Kitchen started preparing your order" }
    ]
  },
  {
    id: 2,
    customer: "Ahmed Raza",
    status: "Ready",
    timestamp: "2026-11-15 09:05:00",
    items: ["Beef Burger", "Lemonade"],
    total: 980,
    history: [
      { status: "Pending", time: "2026-11-15 08:55:00", note: "Order received" },
      { status: "Preparing", time: "2026-11-15 09:00:00", note: "Kitchen started preparing your order" },
      { status: "Ready", time: "2026-11-15 09:05:00", note: "Your order is ready for pickup" }
    ]
  },
  {
    id: 3,
    customer: "Sara Ahmed",
    status: "Delivered",
    timestamp: "2026-11-15 09:10:00",
    items: ["Pizza", "Garlic Bread"],
    total: 1850,
    history: [
      { status: "Pending", time: "2026-11-15 08:45:00", note: "Order received" },
      { status: "Preparing", time: "2026-11-15 08:55:00", note: "Kitchen started preparing your order" },
      { status: "Ready", time: "2026-11-15 09:05:00", note: "Your order is ready" },
      { status: "Delivered", time: "2026-11-15 09:10:00", note: "Order delivered successfully" }
    ]
  },
  {
    id: 4,
    customer: "Usman Malik",
    status: "Pending",
    timestamp: "2026-11-15 09:15:00",
    items: ["Club Sandwich", "Water"],
    total: 760,
    history: [
      { status: "Pending", time: "2026-11-15 09:15:00", note: "Order received" }
    ]
  }
];

const validStatuses = ["Pending", "Preparing", "Ready", "Delivered"];

app.get("/", (_req, res) => {
  res.json({ message: "TaskFlow API is running" });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// GET /orders?search=ali&status=Preparing
app.get("/orders", (req, res) => {
  const search = String(req.query.search || req.query.customer || "").trim().toLowerCase();
  const status = String(req.query.status || "").trim().toLowerCase();

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      !search ||
      order.customer.toLowerCase().includes(search) ||
      String(order.id).includes(search) ||
      order.status.toLowerCase().includes(search);
    const matchesStatus =
      !status || status === "all" || order.status.toLowerCase() === status;
    return matchesSearch && matchesStatus;
  });

  res.json({ total: filteredOrders.length, orders: filteredOrders });
});

// Customer-specific order details and timeline
app.get("/orders/:id", (req, res) => {
  const order = orders.find((item) => item.id === Number(req.params.id));
  if (!order) return res.status(404).json({ message: "Order not found" });
  return res.json(order);
});

// Demo endpoint to change status and broadcast the update to the live board
app.patch("/orders/:id/status", (req, res) => {
  const order = orders.find((item) => item.id === Number(req.params.id));
  if (!order) return res.status(404).json({ message: "Order not found" });

  const nextStatus = String(req.body.status || "");
  if (!validStatuses.includes(nextStatus)) {
    return res.status(400).json({ message: `Status must be one of: ${validStatuses.join(", ")}` });
  }

  order.status = nextStatus;
  const event = {
    status: nextStatus,
    time: new Date().toISOString().replace("T", " ").slice(0, 19),
    note: `Order status changed to ${nextStatus}`
  };
  order.history.push(event);
  order.timestamp = event.time;

  io.emit("orderUpdated", order);
  return res.json(order);
});

io.on("connection", (socket) => {
  console.log(`Client connected: ${socket.id}`);
  socket.on("disconnect", () => console.log(`Client disconnected: ${socket.id}`));
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`TaskFlow API running on port ${PORT}`);
});