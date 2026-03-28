import { AdminLayout } from './AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Button } from '../ui/button';
import { toast } from 'sonner';
import { Settings, DollarSign, Mail, Database } from 'lucide-react';

export function AdminSettings() {
  const handleSaveRates = () => {
    toast.success('Shipping rates updated successfully!');
  };

  const handleSaveEmail = () => {
    toast.success('Email template saved successfully!');
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-600">Configure system settings and preferences</p>
        </div>

        {/* Shipping Rates */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              <CardTitle>Shipping Rates</CardTitle>
            </div>
            <CardDescription>Configure pricing by weight and zone</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="baseRate">Base Rate ($)</Label>
                <Input id="baseRate" type="number" step="0.01" defaultValue="5.99" />
              </div>
              <div>
                <Label htmlFor="weightRate">Rate per lb ($)</Label>
                <Input id="weightRate" type="number" step="0.01" defaultValue="0.50" />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <Label htmlFor="standardMultiplier">Standard Multiplier</Label>
                <Input id="standardMultiplier" type="number" step="0.1" defaultValue="1.0" />
              </div>
              <div>
                <Label htmlFor="priorityMultiplier">Priority Multiplier</Label>
                <Input id="priorityMultiplier" type="number" step="0.1" defaultValue="1.5" />
              </div>
              <div>
                <Label htmlFor="expressMultiplier">Express Multiplier</Label>
                <Input id="expressMultiplier" type="number" step="0.1" defaultValue="2.5" />
              </div>
            </div>
            <Button onClick={handleSaveRates} className="bg-[#22c55e] hover:bg-green-600">
              Save Shipping Rates
            </Button>
          </CardContent>
        </Card>

        {/* Email Templates */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              <CardTitle>Email Templates</CardTitle>
            </div>
            <CardDescription>Manage automated email notifications</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="shipmentCreated">Shipment Created Email</Label>
              <Input
                id="shipmentCreated"
                placeholder="Subject line..."
                defaultValue="Your shipment has been created"
              />
            </div>
            <div>
              <Label htmlFor="shipmentDelivered">Shipment Delivered Email</Label>
              <Input
                id="shipmentDelivered"
                placeholder="Subject line..."
                defaultValue="Your package has been delivered"
              />
            </div>
            <div>
              <Label htmlFor="supportReply">Support Reply Email</Label>
              <Input
                id="supportReply"
                placeholder="Subject line..."
                defaultValue="Response to your support ticket"
              />
            </div>
            <Button onClick={handleSaveEmail} className="bg-[#22c55e] hover:bg-green-600">
              Save Email Templates
            </Button>
          </CardContent>
        </Card>

        {/* System Info */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              <CardTitle>System Information</CardTitle>
            </div>
            <CardDescription>Platform details and statistics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-sm text-gray-600">Platform Version</span>
              <span className="font-medium">1.0.0</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-sm text-gray-600">Database</span>
              <span className="font-medium">PostgreSQL via Supabase</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-sm text-gray-600">Payment Processor</span>
              <span className="font-medium">Stripe (Demo Mode)</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-sm text-gray-600">Last Backup</span>
              <span className="font-medium">{new Date().toLocaleDateString()}</span>
            </div>
          </CardContent>
        </Card>

        {/* System Logs */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              <CardTitle>System Logs</CardTitle>
            </div>
            <CardDescription>Recent system activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {[
                { action: 'User registered', time: '2 minutes ago', level: 'info' },
                { action: 'Shipment created', time: '5 minutes ago', level: 'info' },
                { action: 'Payment processed', time: '10 minutes ago', level: 'success' },
                { action: 'Support ticket opened', time: '15 minutes ago', level: 'warning' },
                { action: 'Shipment delivered', time: '20 minutes ago', level: 'success' },
              ].map((log, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
                  <span className="font-medium">{log.action}</span>
                  <span className="text-gray-600">{log.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
