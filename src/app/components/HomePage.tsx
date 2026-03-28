import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Package, MapPin, Shield, Clock } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useAuth } from '../context/AuthContext';

export function HomePage() {
  const [trackingNumber, setTrackingNumber] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (trackingNumber.trim()) {
      navigate(`/track?number=${trackingNumber}`);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="bg-[#333366] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center gap-2">
              <Package className="h-8 w-8 text-[#CC0000]" />
              <span className="text-2xl font-bold">ShipExpress</span>
            </Link>
            <div className="flex items-center gap-4">
              {user ? (
                <Button 
                  onClick={() => navigate(user.role === 'admin' ? '/admin/dashboard' : '/client/dashboard')}
                  className="bg-[#CC0000] hover:bg-red-700"
                >
                  Dashboard
                </Button>
              ) : (
                <>
                  <Link to="/login">
                    <Button variant="ghost" className="text-white hover:bg-[#4444aa]">
                      Login
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button className="bg-[#CC0000] hover:bg-red-700">
                      Register
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-[#333366] to-[#4444aa] text-white py-12 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-3xl sm:text-5xl font-bold mb-6">Fast, Reliable Shipping Nationwide</h1>
            <p className="text-base sm:text-xl mb-8 text-gray-200">
              Track packages, ship with confidence, and manage all your deliveries in one place
            </p>

            {/* Quick Track */}
            <div className="max-w-2xl mx-auto mb-8">
              <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-2">
                <Input
                  type="text"
                  placeholder="Enter tracking number"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  className="flex-1 h-12 sm:h-14 text-base sm:text-lg bg-white text-gray-900"
                />
                <Button type="submit" size="lg" className="bg-[#CC0000] hover:bg-red-700 sm:px-8">
                  Track Package
                </Button>
              </form>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link to={user ? "/client/ship" : "/register"} className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto bg-white text-[#333366] hover:bg-gray-100">
                  <Package className="mr-2 h-5 w-5" />
                  Ship Now
                </Button>
              </Link>
              <Link to="/track" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto border-white text-white hover:bg-white hover:text-[#333366]">
                  <MapPin className="mr-2 h-5 w-5" />
                  Track Shipment
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12 text-[#333366]">Why Choose ShipExpress?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-6 rounded-lg border-2 border-gray-200 hover:border-[#CC0000] transition-colors">
              <div className="bg-[#333366] text-white rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <Clock className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-[#333366]">Fast Delivery</h3>
              <p className="text-gray-600">Express shipping available with delivery in 2-3 business days nationwide</p>
            </div>
            
            <div className="text-center p-6 rounded-lg border-2 border-gray-200 hover:border-[#CC0000] transition-colors">
              <div className="bg-[#333366] text-white rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <MapPin className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-[#333366]">Real-Time Tracking</h3>
              <p className="text-gray-600">Track your packages in real-time with GPS-enabled location updates</p>
            </div>
            
            <div className="text-center p-6 rounded-lg border-2 border-gray-200 hover:border-[#CC0000] transition-colors">
              <div className="bg-[#333366] text-white rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <Shield className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-[#333366]">Secure & Insured</h3>
              <p className="text-gray-600">All shipments are fully insured and handled with maximum security</p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-[#CC0000] text-white py-16">
        <div className="max-w-4xl mx-auto text-center px-4">
          <h2 className="text-3xl font-bold mb-4">Ready to Ship?</h2>
          <p className="text-xl mb-8">Join thousands of satisfied customers shipping with ShipExpress</p>
          <Link to="/register">
            <Button size="lg" className="bg-white text-[#CC0000] hover:bg-gray-100">
              Get Started Today
            </Button>
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-[#333366] text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p>&copy; 2026 ShipExpress. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
