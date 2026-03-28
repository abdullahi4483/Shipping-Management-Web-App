import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Package } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await login(email, password);
      toast.success("Login successful!");

      // Get updated user info after login
      const token = localStorage.getItem("authToken");
      if (token) {
        const userRole = JSON.parse(atob(token.split(".")[1])).role;
        navigate(
          userRole === "admin" ? "/admin/dashboard" : "/client/dashboard",
        );
      }
    } catch (error: any) {
      toast.error(error.message || "Login failed");
    } finally {
      setIsLoading(true);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#333366] to-[#4444aa] flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Package className="h-12 w-12 text-[#CC0000]" />
          </div>
          <CardTitle className="text-2xl text-[#333366]">
            Welcome Back
          </CardTitle>
          <CardDescription>Sign in to your ShipExpress account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-[#CC0000] hover:bg-red-700"
              disabled={isLoading}
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            <span className="text-gray-600">Don't have an account? </span>
            <Link
              to="/client/dashboard"
              className="text-[#CC0000] hover:underline font-medium"
            >
              Register
            </Link>
          </div>
          <div className="mt-2 text-center">
            <Link
              to="/admin/dashboard"
              className="text-sm text-gray-600 hover:text-gray-800"
            >
              Back to Home
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
