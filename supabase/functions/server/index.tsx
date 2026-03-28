import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import * as bcrypt from "npm:bcryptjs";
import { sign, verify } from "npm:djwt@3.0.2";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// JWT Secret Key
const JWT_SECRET = await crypto.subtle.generateKey(
  { name: "HMAC", hash: "SHA-512" },
  true,
  ["sign", "verify"]
);

// Helper function to generate tracking number
function generateTrackingNumber() {
  const prefix = "TRK";
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}${timestamp}${random}`;
}

// Helper function to verify JWT
async function verifyToken(token: string) {
  try {
    const payload = await verify(token, JWT_SECRET);
    return payload;
  } catch {
    return null;
  }
}

// Middleware to check authentication
async function authMiddleware(c: any, next: any) {
  const authHeader = c.req.header("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized - No token provided" }, 401);
  }

  const token = authHeader.substring(7);
  const payload = await verifyToken(token);
  
  if (!payload) {
    return c.json({ error: "Unauthorized - Invalid token" }, 401);
  }

  c.set("user", payload);
  await next();
}

// Middleware to check admin role
async function adminMiddleware(c: any, next: any) {
  const user = c.get("user");
  if (user.role !== "admin") {
    return c.json({ error: "Forbidden - Admin access required" }, 403);
  }
  await next();
}

// Health check endpoint
app.get("/make-server-309c46c1/health", (c) => {
  return c.json({ status: "ok" });
});

// ==================== AUTH ROUTES ====================

// Register
app.post("/make-server-309c46c1/auth/register", async (c) => {
  try {
    const body = await c.req.json();
    const { name, email, password, role, accountType } = body;

    if (!name || !email || !password || !role) {
      return c.json({ error: "Missing required fields" }, 400);
    }

    // Check if user exists
    const existingUser = await kv.get(`user:email:${email}`);
    if (existingUser) {
      return c.json({ error: "User already exists" }, 400);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate user ID
    const userId = crypto.randomUUID();

    // Create user object
    // Allow admin registration via special email pattern for demo purposes
    const isAdmin = email.includes('admin') || role === 'admin';
    
    const user = {
      id: userId,
      name,
      email,
      password: hashedPassword,
      role: isAdmin ? "admin" : "client",
      accountType: accountType || "personal",
      balance: accountType === "business" ? 100 : 0, // Give business accounts $100 starting balance
      status: "active",
      createdAt: new Date().toISOString(),
    };

    // Store user
    await kv.set(`user:${userId}`, user);
    await kv.set(`user:email:${email}`, userId);

    // Generate JWT token
    const token = await sign(
      { userId, email, role: user.role, exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 7) },
      JWT_SECRET
    );

    // Return user without password
    const { password: _, ...userWithoutPassword } = user;

    return c.json({ user: userWithoutPassword, token });
  } catch (error) {
    console.error("Registration error:", error);
    return c.json({ error: "Registration failed" }, 500);
  }
});

// Login
app.post("/make-server-309c46c1/auth/login", async (c) => {
  try {
    const body = await c.req.json();
    const { email, password } = body;

    if (!email || !password) {
      return c.json({ error: "Missing email or password" }, 400);
    }

    // Get user ID from email
    const userId = await kv.get(`user:email:${email}`);
    if (!userId) {
      return c.json({ error: "Invalid credentials" }, 401);
    }

    // Get user
    const user = await kv.get(`user:${userId}`);
    if (!user) {
      return c.json({ error: "Invalid credentials" }, 401);
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return c.json({ error: "Invalid credentials" }, 401);
    }

    if (user.status !== "active") {
      return c.json({ error: "Account is inactive" }, 403);
    }

    // Generate JWT token
    const token = await sign(
      { userId: user.id, email: user.email, role: user.role, exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 7) },
      JWT_SECRET
    );

    // Return user without password
    const { password: _, ...userWithoutPassword } = user;

    return c.json({ user: userWithoutPassword, token });
  } catch (error) {
    console.error("Login error:", error);
    return c.json({ error: "Login failed" }, 500);
  }
});

// Get current user
app.get("/make-server-309c46c1/auth/me", authMiddleware, async (c) => {
  try {
    const userPayload = c.get("user");
    const user = await kv.get(`user:${userPayload.userId}`);
    
    if (!user) {
      return c.json({ error: "User not found" }, 404);
    }

    const { password: _, ...userWithoutPassword } = user;
    return c.json({ user: userWithoutPassword });
  } catch (error) {
    console.error("Get user error:", error);
    return c.json({ error: "Failed to get user" }, 500);
  }
});

// ==================== SHIPMENT ROUTES ====================

// Create shipment
app.post("/make-server-309c46c1/shipments/create", authMiddleware, async (c) => {
  try {
    const userPayload = c.get("user");
    const body = await c.req.json();
    const { sender, recipient, packageInfo, shippingSpeed, cost, paymentMethod } = body;

    // Get user to check balance
    const user = await kv.get(`user:${userPayload.userId}`);
    
    if (paymentMethod === "balance") {
      if (user.balance < cost) {
        return c.json({ error: "Insufficient balance" }, 400);
      }
      // Deduct from balance
      user.balance -= cost;
      await kv.set(`user:${userPayload.userId}`, user);
    }

    const shipmentId = crypto.randomUUID();
    const trackingNumber = generateTrackingNumber();

    const shipment = {
      id: shipmentId,
      userId: userPayload.userId,
      sender,
      recipient,
      packageInfo,
      shippingSpeed,
      status: "label_created",
      trackingNumber,
      cost,
      paymentMethod,
      createdAt: new Date().toISOString(),
      estimatedDelivery: new Date(Date.now() + (shippingSpeed === "express" ? 2 : shippingSpeed === "priority" ? 3 : 7) * 24 * 60 * 60 * 1000).toISOString(),
      location: {
        lat: 40.7128,
        lng: -74.0060,
        address: sender.address,
      },
      timeline: [
        {
          status: "label_created",
          timestamp: new Date().toISOString(),
          location: sender.address,
        }
      ]
    };

    await kv.set(`shipment:${shipmentId}`, shipment);
    await kv.set(`shipment:tracking:${trackingNumber}`, shipmentId);
    
    // Add to user's shipments list
    const userShipments = await kv.get(`shipments:user:${userPayload.userId}`) || [];
    userShipments.push(shipmentId);
    await kv.set(`shipments:user:${userPayload.userId}`, userShipments);

    // Create payment record
    const paymentId = crypto.randomUUID();
    const payment = {
      id: paymentId,
      userId: userPayload.userId,
      shipmentId,
      amount: cost,
      method: paymentMethod,
      type: "shipment",
      status: "completed",
      date: new Date().toISOString(),
    };
    await kv.set(`payment:${paymentId}`, payment);

    return c.json({ shipment, message: "Shipment created successfully" });
  } catch (error) {
    console.error("Create shipment error:", error);
    return c.json({ error: "Failed to create shipment" }, 500);
  }
});

// Get user shipments
app.get("/make-server-309c46c1/shipments/user", authMiddleware, async (c) => {
  try {
    const userPayload = c.get("user");
    const shipmentIds = await kv.get(`shipments:user:${userPayload.userId}`) || [];
    
    const shipments = await Promise.all(
      shipmentIds.map(id => kv.get(`shipment:${id}`))
    );

    return c.json({ shipments: shipments.filter(s => s !== null) });
  } catch (error) {
    console.error("Get user shipments error:", error);
    return c.json({ error: "Failed to get shipments" }, 500);
  }
});

// Track shipment
app.get("/make-server-309c46c1/shipments/track/:trackingNumber", async (c) => {
  try {
    const trackingNumber = c.req.param("trackingNumber");
    const shipmentId = await kv.get(`shipment:tracking:${trackingNumber}`);
    
    if (!shipmentId) {
      return c.json({ error: "Tracking number not found" }, 404);
    }

    const shipment = await kv.get(`shipment:${shipmentId}`);
    return c.json({ shipment });
  } catch (error) {
    console.error("Track shipment error:", error);
    return c.json({ error: "Failed to track shipment" }, 500);
  }
});

// Update shipment status (Admin only)
app.put("/make-server-309c46c1/shipments/:id/status", authMiddleware, adminMiddleware, async (c) => {
  try {
    const shipmentId = c.req.param("id");
    const body = await c.req.json();
    const { status, location } = body;

    const shipment = await kv.get(`shipment:${shipmentId}`);
    if (!shipment) {
      return c.json({ error: "Shipment not found" }, 404);
    }

    shipment.status = status;
    if (location) {
      shipment.location = location;
    }
    
    // Add to timeline
    shipment.timeline.push({
      status,
      timestamp: new Date().toISOString(),
      location: location?.address || shipment.location.address,
    });

    await kv.set(`shipment:${shipmentId}`, shipment);

    return c.json({ shipment, message: "Shipment status updated" });
  } catch (error) {
    console.error("Update shipment error:", error);
    return c.json({ error: "Failed to update shipment" }, 500);
  }
});

// ==================== PAYMENT ROUTES ====================

// Add funds
app.post("/make-server-309c46c1/payments/add-funds", authMiddleware, async (c) => {
  try {
    const userPayload = c.get("user");
    const body = await c.req.json();
    const { amount, paymentMethodId } = body;

    if (!amount || amount <= 0) {
      return c.json({ error: "Invalid amount" }, 400);
    }

    // Get user
    const user = await kv.get(`user:${userPayload.userId}`);
    user.balance += amount;
    await kv.set(`user:${userPayload.userId}`, user);

    // Create payment record
    const paymentId = crypto.randomUUID();
    const payment = {
      id: paymentId,
      userId: userPayload.userId,
      amount,
      method: "stripe",
      type: "add_funds",
      status: "completed",
      date: new Date().toISOString(),
      paymentMethodId,
    };
    await kv.set(`payment:${paymentId}`, payment);

    return c.json({ balance: user.balance, message: "Funds added successfully" });
  } catch (error) {
    console.error("Add funds error:", error);
    return c.json({ error: "Failed to add funds" }, 500);
  }
});

// Get user payments
app.get("/make-server-309c46c1/payments/user", authMiddleware, async (c) => {
  try {
    const userPayload = c.get("user");
    
    // Get all payments for user
    const allPayments = await kv.getByPrefix("payment:");
    const userPayments = allPayments
      .filter(p => p.userId === userPayload.userId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return c.json({ payments: userPayments });
  } catch (error) {
    console.error("Get payments error:", error);
    return c.json({ error: "Failed to get payments" }, 500);
  }
});

// ==================== SUPPORT TICKET ROUTES ====================

// Create ticket
app.post("/make-server-309c46c1/support/tickets", authMiddleware, async (c) => {
  try {
    const userPayload = c.get("user");
    const body = await c.req.json();
    const { subject, message, trackingNumber } = body;

    const ticketId = crypto.randomUUID();
    const ticket = {
      id: ticketId,
      userId: userPayload.userId,
      subject,
      message,
      trackingNumber,
      status: "open",
      assignedTo: null,
      createdAt: new Date().toISOString(),
      replies: [],
    };

    await kv.set(`ticket:${ticketId}`, ticket);

    return c.json({ ticket, message: "Ticket created successfully" });
  } catch (error) {
    console.error("Create ticket error:", error);
    return c.json({ error: "Failed to create ticket" }, 500);
  }
});

// Get tickets
app.get("/make-server-309c46c1/support/tickets", authMiddleware, async (c) => {
  try {
    const userPayload = c.get("user");
    const allTickets = await kv.getByPrefix("ticket:");
    
    let tickets;
    if (userPayload.role === "admin") {
      tickets = allTickets;
    } else {
      tickets = allTickets.filter(t => t.userId === userPayload.userId);
    }

    return c.json({ tickets });
  } catch (error) {
    console.error("Get tickets error:", error);
    return c.json({ error: "Failed to get tickets" }, 500);
  }
});

// Update ticket
app.put("/make-server-309c46c1/support/tickets/:id", authMiddleware, async (c) => {
  try {
    const ticketId = c.req.param("id");
    const body = await c.req.json();
    const { status, reply, assignedTo } = body;

    const ticket = await kv.get(`ticket:${ticketId}`);
    if (!ticket) {
      return c.json({ error: "Ticket not found" }, 404);
    }

    if (status) {
      ticket.status = status;
    }
    if (assignedTo !== undefined) {
      ticket.assignedTo = assignedTo;
    }
    if (reply) {
      const userPayload = c.get("user");
      ticket.replies.push({
        id: crypto.randomUUID(),
        senderRole: userPayload.role,
        message: reply,
        createdAt: new Date().toISOString(),
      });
    }

    await kv.set(`ticket:${ticketId}`, ticket);

    return c.json({ ticket, message: "Ticket updated successfully" });
  } catch (error) {
    console.error("Update ticket error:", error);
    return c.json({ error: "Failed to update ticket" }, 500);
  }
});

// ==================== ADMIN ROUTES ====================

// Get admin stats
app.get("/make-server-309c46c1/admin/stats", authMiddleware, adminMiddleware, async (c) => {
  try {
    const allUsers = await kv.getByPrefix("user:");
    const users = allUsers.filter(u => u.id); // Filter valid users
    
    const allShipments = await kv.getByPrefix("shipment:");
    const shipments = allShipments.filter(s => s.id);
    
    const allPayments = await kv.getByPrefix("payment:");
    const payments = allPayments.filter(p => p.id);

    const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const pendingShipments = shipments.filter(s => !["delivered", "cancelled"].includes(s.status)).length;

    const stats = {
      totalUsers: users.length,
      totalShipments: shipments.length,
      totalRevenue,
      pendingShipments,
    };

    return c.json({ stats });
  } catch (error) {
    console.error("Get admin stats error:", error);
    return c.json({ error: "Failed to get stats" }, 500);
  }
});

// Get all users
app.get("/make-server-309c46c1/admin/users", authMiddleware, adminMiddleware, async (c) => {
  try {
    const allUsers = await kv.getByPrefix("user:");
    const users = allUsers
      .filter(u => u.id)
      .map(({ password: _, ...user }) => user);

    return c.json({ users });
  } catch (error) {
    console.error("Get users error:", error);
    return c.json({ error: "Failed to get users" }, 500);
  }
});

// Update user
app.put("/make-server-309c46c1/admin/users/:id", authMiddleware, adminMiddleware, async (c) => {
  try {
    const userId = c.req.param("id");
    const body = await c.req.json();
    const { status, balance, role } = body;

    const user = await kv.get(`user:${userId}`);
    if (!user) {
      return c.json({ error: "User not found" }, 404);
    }

    if (status !== undefined) user.status = status;
    if (balance !== undefined) user.balance = balance;
    if (role !== undefined) user.role = role;

    await kv.set(`user:${userId}`, user);

    const { password: _, ...userWithoutPassword } = user;
    return c.json({ user: userWithoutPassword, message: "User updated successfully" });
  } catch (error) {
    console.error("Update user error:", error);
    return c.json({ error: "Failed to update user" }, 500);
  }
});

// Get all shipments (admin)
app.get("/make-server-309c46c1/admin/shipments", authMiddleware, adminMiddleware, async (c) => {
  try {
    const allShipments = await kv.getByPrefix("shipment:");
    const shipments = allShipments.filter(s => s.id);

    return c.json({ shipments });
  } catch (error) {
    console.error("Get shipments error:", error);
    return c.json({ error: "Failed to get shipments" }, 500);
  }
});

// Get all payments (admin)
app.get("/make-server-309c46c1/admin/payments", authMiddleware, adminMiddleware, async (c) => {
  try {
    const allPayments = await kv.getByPrefix("payment:");
    const payments = allPayments
      .filter(p => p.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return c.json({ payments });
  } catch (error) {
    console.error("Get payments error:", error);
    return c.json({ error: "Failed to get payments" }, 500);
  }
});

// Get revenue data
app.get("/make-server-309c46c1/admin/revenue", authMiddleware, adminMiddleware, async (c) => {
  try {
    const allPayments = await kv.getByPrefix("payment:");
    const payments = allPayments.filter(p => p.id && p.type === "shipment");

    // Group by date
    const revenueByDate: Record<string, number> = {};
    payments.forEach(p => {
      const date = new Date(p.date).toISOString().split('T')[0];
      revenueByDate[date] = (revenueByDate[date] || 0) + p.amount;
    });

    const revenueData = Object.entries(revenueByDate).map(([date, amount]) => ({
      date,
      amount,
    }));

    return c.json({ revenueData });
  } catch (error) {
    console.error("Get revenue error:", error);
    return c.json({ error: "Failed to get revenue" }, 500);
  }
});

// Delete user (admin)
app.delete("/make-server-309c46c1/admin/users/:id", authMiddleware, adminMiddleware, async (c) => {
  try {
    const userId = c.req.param("id");
    const user = await kv.get(`user:${userId}`);
    
    if (!user) {
      return c.json({ error: "User not found" }, 404);
    }

    await kv.del(`user:${userId}`);
    await kv.del(`user:email:${user.email}`);

    return c.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Delete user error:", error);
    return c.json({ error: "Failed to delete user" }, 500);
  }
});

Deno.serve(app.fetch);