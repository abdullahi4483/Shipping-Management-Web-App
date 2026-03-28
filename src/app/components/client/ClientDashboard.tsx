import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Package, Clock, CheckCircle, TrendingUp } from 'lucide-react';
import { ClientLayout } from './ClientLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { useAuth } from '../../context/AuthContext';
import { projectId } from '/utils/supabase/info';

interface Shipment {
  id: string;
  trackingNumber: string;
  recipient: { name: string; address: string };
  status: string;
  cost: number;
  createdAt: string;
}

export function ClientDashboard() {
  const { user, token } = useAuth();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    delivered: 0,
  });

  const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-309c46c1`;

  useEffect(() => {
    fetchShipments();
  }, []);

  const fetchShipments = async () => {
    try {
      const response = await fetch(`${API_URL}/shipments/user`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setShipments(data.shipments || []);
        
        // Calculate stats
        const total = data.shipments.length;
        const pending = data.shipments.filter((s: Shipment) => 
          !['delivered', 'cancelled'].includes(s.status)
        ).length;
        const delivered = data.shipments.filter((s: Shipment) => s.status === 'delivered').length;
        
        setStats({ total, pending, delivered });
      }
    } catch (error) {
      console.error('Error fetching shipments:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: any }> = {
      label_created: { label: 'Label Created', variant: 'secondary' },
      picked_up: { label: 'Picked Up', variant: 'default' },
      in_transit: { label: 'In Transit', variant: 'default' },
      out_for_delivery: { label: 'Out for Delivery', variant: 'default' },
      delivered: { label: 'Delivered', variant: 'default' },
      cancelled: { label: 'Cancelled', variant: 'destructive' },
    };

    const statusInfo = statusMap[status] || { label: status, variant: 'secondary' };
    return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>;
  };

  const recentShipments = shipments.slice(0, 5);

  return (
    <ClientLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-[#333366]">Dashboard</h1>
          <p className="text-gray-600">Welcome back, {user?.name}!</p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Shipments</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#333366]">{stats.total}</div>
              <p className="text-xs text-muted-foreground">All time shipments</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
              <p className="text-xs text-muted-foreground">In progress</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Delivered</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.delivered}</div>
              <p className="text-xs text-muted-foreground">Successfully delivered</p>
            </CardContent>
          </Card>
        </div>

        {user?.accountType === 'business' && (
          <Card className="border-[#CC0000]">
            <CardHeader>
              <CardTitle className="text-[#333366]">Account Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-[#333366]">
                    ${user.balance?.toFixed(2)}
                  </div>
                  <p className="text-sm text-gray-600">Available balance</p>
                </div>
                <Link to="/client/billing">
                  <Button className="bg-[#CC0000] hover:bg-red-700">
                    <TrendingUp className="mr-2 h-4 w-4" />
                    Add Funds
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#333366]">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-4">
            <Link to="/client/ship" className="flex-1">
              <Button className="w-full bg-[#CC0000] hover:bg-red-700">
                Ship New Package
              </Button>
            </Link>
            <Link to="/client/track" className="flex-1">
              <Button variant="outline" className="w-full">
                Track Shipment
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Recent Shipments */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#333366]">Recent Shipments</CardTitle>
            <CardDescription>Your latest shipping activity</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading...</div>
            ) : recentShipments.length === 0 ? (
              <div className="text-center py-8">
                <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No shipments yet</p>
                <Link to="/client/ship">
                  <Button className="mt-4 bg-[#CC0000] hover:bg-red-700">
                    Create Your First Shipment
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {recentShipments.map((shipment) => (
                  <div
                    key={shipment.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 border rounded-lg hover:bg-gray-50 gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Package className="h-5 w-5 text-[#333366] flex-shrink-0" />
                      <div className="min-w-0">
                        <div className="font-medium text-[#333366] truncate">{shipment.trackingNumber}</div>
                        <div className="text-sm text-gray-600 truncate">To: {shipment.recipient.name}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4">
                      <div className="text-right">
                        <div className="font-medium">${shipment.cost.toFixed(2)}</div>
                        <div className="text-xs text-gray-500">
                          {new Date(shipment.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      {getStatusBadge(shipment.status)}
                      <Link to={`/client/track?number=${shipment.trackingNumber}`}>
                        <Button variant="ghost" size="sm">
                          Track
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ClientLayout>
  );
}
