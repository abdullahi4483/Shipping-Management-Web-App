import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { ClientLayout } from './ClientLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';
import { projectId } from '/utils/supabase/info';
import { Package, MapPin, Clock, CheckCircle2 } from 'lucide-react';

// Fix Leaflet default icon issue
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

interface Shipment {
  id: string;
  trackingNumber: string;
  sender: any;
  recipient: any;
  status: string;
  createdAt: string;
  estimatedDelivery: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  timeline: Array<{
    status: string;
    timestamp: string;
    location: string;
  }>;
}

export function TrackPackage() {
  const [searchParams] = useSearchParams();
  const [trackingNumber, setTrackingNumber] = useState(searchParams.get('number') || '');
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(false);

  const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-309c46c1`;

  useEffect(() => {
    if (searchParams.get('number')) {
      handleTrack();
    }
  }, []);

  const handleTrack = async () => {
    if (!trackingNumber.trim()) {
      toast.error('Please enter a tracking number');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/shipments/track/${trackingNumber}`);

      if (!response.ok) {
        throw new Error('Tracking number not found');
      }

      const data = await response.json();
      setShipment(data.shipment);
    } catch (error: any) {
      toast.error(error.message || 'Failed to track shipment');
      setShipment(null);
    } finally {
      setLoading(false);
    }
  };

  const getStatusInfo = (status: string) => {
    const statusMap: Record<string, { label: string; color: string; icon: any }> = {
      label_created: { label: 'Label Created', color: 'bg-gray-500', icon: Package },
      picked_up: { label: 'Picked Up', color: 'bg-blue-500', icon: Package },
      in_transit: { label: 'In Transit', color: 'bg-yellow-500', icon: MapPin },
      out_for_delivery: { label: 'Out for Delivery', color: 'bg-orange-500', icon: MapPin },
      delivered: { label: 'Delivered', color: 'bg-green-500', icon: CheckCircle2 },
    };
    return statusMap[status] || { label: status, color: 'bg-gray-500', icon: Package };
  };

  const statuses = ['label_created', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered'];
  const currentStatusIndex = shipment ? statuses.indexOf(shipment.status) : -1;

  // Render without ClientLayout wrapper for public access, or with it if accessed from client portal
  const TrackContent = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl text-[#333366]">Track Your Package</CardTitle>
          <CardDescription>Enter your tracking number to see real-time updates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <div className="flex-1">
              <Label htmlFor="trackingNumber" className="sr-only">Tracking Number</Label>
              <Input
                id="trackingNumber"
                placeholder="Enter tracking number (e.g., TRK123456)"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleTrack()}
              />
            </div>
            <Button onClick={handleTrack} disabled={loading} className="bg-[#CC0000] hover:bg-red-700">
              {loading ? 'Tracking...' : 'Track'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {shipment && (
        <>
          {/* Status Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="text-[#333366]">Shipment Status</CardTitle>
              <div className="flex items-center gap-2 mt-2">
                <Badge className={`${getStatusInfo(shipment.status).color} text-white`}>
                  {getStatusInfo(shipment.status).label}
                </Badge>
                <span className="text-sm text-gray-600">
                  Tracking #: {shipment.trackingNumber}
                </span>
              </div>
            </CardHeader>
            <CardContent>
              {/* Visual Timeline */}
              <div className="relative">
                <div className="absolute top-5 left-0 right-0 h-1 bg-gray-200" />
                <div 
                  className="absolute top-5 left-0 h-1 bg-[#CC0000] transition-all duration-500"
                  style={{ width: `${(currentStatusIndex / (statuses.length - 1)) * 100}%` }}
                />
                
                <div className="relative flex justify-between">
                  {statuses.map((status, idx) => {
                    const info = getStatusInfo(status);
                    const Icon = info.icon;
                    const isCompleted = idx <= currentStatusIndex;
                    const isCurrent = idx === currentStatusIndex;

                    return (
                      <div key={status} className="flex flex-col items-center">
                        <div
                          className={`w-7 h-7 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-colors ${
                            isCompleted ? info.color : 'bg-gray-200'
                          } ${isCurrent ? 'ring-2 sm:ring-4 ring-offset-2 ring-[#CC0000]' : ''}`}
                        >
                          <Icon className="h-3 w-3 sm:h-5 sm:w-5 text-white" />
                        </div>
                        <div className={`text-xs mt-2 text-center max-w-[50px] sm:max-w-[80px] hidden sm:block ${isCompleted ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
                          {info.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Delivery Info */}
              <div className="mt-8 grid md:grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 text-gray-600 mb-2">
                    <Clock className="h-4 w-4" />
                    <span className="text-sm font-medium">Estimated Delivery</span>
                  </div>
                  <div className="text-lg font-semibold text-[#333366]">
                    {new Date(shipment.estimatedDelivery).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </div>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 text-gray-600 mb-2">
                    <MapPin className="h-4 w-4" />
                    <span className="text-sm font-medium">Current Location</span>
                  </div>
                  <div className="text-sm font-medium text-[#333366]">
                    {shipment.location.address}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Map */}
          <Card>
            <CardHeader>
              <CardTitle className="text-[#333366]">Package Location</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[250px] sm:h-[400px] rounded-lg overflow-hidden border">
                <MapContainer
                  center={[shipment.location.lat, shipment.location.lng]}
                  zoom={13}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Marker position={[shipment.location.lat, shipment.location.lng]}>
                    <Popup>
                      <div className="text-center">
                        <div className="font-semibold">Package Location</div>
                        <div className="text-sm">{shipment.location.address}</div>
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            </CardContent>
          </Card>

          {/* Timeline History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-[#333366]">Tracking History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {shipment.timeline.slice().reverse().map((event, idx) => {
                  const info = getStatusInfo(event.status);
                  const Icon = info.icon;
                  
                  return (
                    <div key={idx} className="flex gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${info.color} flex-shrink-0`}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-[#333366]">{info.label}</div>
                        <div className="text-sm text-gray-600">{event.location}</div>
                        <div className="text-xs text-gray-500">
                          {new Date(event.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Shipment Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-[#333366]">Shipment Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold text-[#333366] mb-2">From</h4>
                  <div className="text-sm text-gray-600">
                    <div>{shipment.sender.name}</div>
                    <div>{shipment.sender.address}</div>
                    <div>{shipment.sender.city}, {shipment.sender.state} {shipment.sender.zip}</div>
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold text-[#333366] mb-2">To</h4>
                  <div className="text-sm text-gray-600">
                    <div>{shipment.recipient.name}</div>
                    <div>{shipment.recipient.address}</div>
                    <div>{shipment.recipient.city}, {shipment.recipient.state} {shipment.recipient.zip}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );

  // Check if we're in the client portal context (has /client/ in path)
  const isClientPortal = window.location.pathname.includes('/client/');

  if (isClientPortal) {
    return (
      <ClientLayout>
        <TrackContent />
      </ClientLayout>
    );
  }

  // Public tracking page
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-[#333366] text-white shadow-lg mb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <a href="/" className="flex items-center gap-2">
              <Package className="h-8 w-8 text-[#CC0000]" />
              <span className="text-2xl font-bold">ShipExpress</span>
            </a>
            <div className="flex items-center gap-4">
              <a href="/login">
                <Button variant="ghost" className="text-white hover:bg-[#4444aa]">
                  Login
                </Button>
              </a>
              <a href="/register">
                <Button className="bg-[#CC0000] hover:bg-red-700">
                  Register
                </Button>
              </a>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <TrackContent />
      </div>
    </div>
  );
}
