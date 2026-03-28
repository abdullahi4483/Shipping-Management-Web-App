import { createBrowserRouter } from "react-router";
import { Root } from "./components/Root";
import { HomePage } from "./components/HomePage";
import { LoginPage } from "./components/LoginPage";
import { RegisterPage } from "./components/RegisterPage";
import { ClientDashboard } from "./components/client/ClientDashboard";
import { ShipPackage } from "./components/client/ShipPackage";
import { TrackPackage } from "./components/client/TrackPackage";
import { BillingPage } from "./components/client/BillingPage";
import { ProfilePage } from "./components/client/ProfilePage";
import { SupportPage } from "./components/client/SupportPage";
import { AdminDashboard } from "./components/admin/AdminDashboard";
import { UserManagement } from "./components/admin/UserManagement";
import { ShipmentManagement } from "./components/admin/ShipmentManagement";
import { AdminBilling } from "./components/admin/AdminBilling";
import { TicketManagement } from "./components/admin/TicketManagement";
import { AdminSettings } from "./components/admin/AdminSettings";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, Component: HomePage },
      { path: "login", Component: LoginPage },
      { path: "register", Component: RegisterPage },
      { path: "track", Component: TrackPackage },
      // Client routes
      { path: "client/dashboard", Component: ClientDashboard },
      { path: "client/ship", Component: ShipPackage },
      { path: "client/track", Component: TrackPackage },
      { path: "client/billing", Component: BillingPage },
      { path: "client/profile", Component: ProfilePage },
      { path: "client/support", Component: SupportPage },
      // Admin routes
      { path: "admin/dashboard", Component: AdminDashboard },
      { path: "admin/users", Component: UserManagement },
      { path: "admin/shipments", Component: ShipmentManagement },
      { path: "admin/billing", Component: AdminBilling },
      { path: "admin/tickets", Component: TicketManagement },
      { path: "admin/settings", Component: AdminSettings },
    ],
  },
]);
