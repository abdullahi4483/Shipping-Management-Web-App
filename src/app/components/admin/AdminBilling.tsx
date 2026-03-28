import { useEffect, useState } from 'react';
import { AdminLayout } from './AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useAuth } from '../../context/AuthContext';
import { projectId } from '/utils/supabase/info';
import { DollarSign, Download, TrendingUp } from 'lucide-react';
import { Line, LineChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Bar, BarChart } from 'recharts';
import jsPDF from 'jspdf';
import { toast } from 'sonner';

interface Payment {
  id: string;
  userId: string;
  amount: number;
  method: string;
  type: string;
  status: string;
  date: string;
}

export function AdminBilling() {
  const { token } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);

  const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-309c46c1`;

  useEffect(() => {
    fetchRevenue();
  }, []);

  const fetchRevenue = async () => {
    try {
      const [revenueRes, statsRes] = await Promise.all([
        fetch(`${API_URL}/admin/revenue`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }),
        fetch(`${API_URL}/admin/stats`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }),
      ]);

      if (revenueRes.ok) {
        const revenueData = await revenueRes.json();
        const chartData = revenueData.revenueData.slice(-30).map((item: any) => ({
          date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          revenue: item.amount,
        }));
        setRevenueData(chartData);
      }

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setTotalRevenue(statsData.stats.totalRevenue);
      }

      // Fetch all payments for the table - Get via API instead
      const paymentsRes = await fetch(`${API_URL}/admin/payments`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (paymentsRes.ok) {
        const paymentsData = await paymentsRes.json();
        setPayments((paymentsData.payments || []).slice(0, 50));
      }
    } catch (error) {
      console.error('Error fetching revenue:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportReport = (format: 'csv' | 'pdf') => {
    if (format === 'csv') {
      const headers = ['Date', 'Type', 'Amount', 'Method', 'Status'];
      const rows = payments.map(p => [
        new Date(p.date).toLocaleDateString(),
        p.type,
        p.amount.toFixed(2),
        p.method,
        p.status,
      ]);
      
      const csvContent = [
        headers.join(','),
        ...rows.map(r => r.join(','))
      ].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `revenue-report-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      toast.success('CSV report downloaded!');
    } else if (format === 'pdf') {
      const doc = new jsPDF();
      
      doc.setFontSize(20);
      doc.text('Revenue Report', 20, 20);
      
      doc.setFontSize(12);
      doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 30);
      doc.text(`Total Revenue: $${totalRevenue.toFixed(2)}`, 20, 37);
      
      doc.setFontSize(10);
      let y = 50;
      doc.text('Recent Transactions:', 20, y);
      y += 7;
      
      payments.slice(0, 20).forEach((payment, idx) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.text(
          `${new Date(payment.date).toLocaleDateString()} - ${payment.type} - $${payment.amount.toFixed(2)}`,
          20,
          y
        );
        y += 7;
      });
      
      doc.save(`revenue-report-${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success('PDF report downloaded!');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Billing & Revenue</h1>
            <p className="text-gray-600">Financial overview and transactions</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button onClick={() => exportReport('csv')} variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
            <Button onClick={() => exportReport('pdf')} className="bg-[#22c55e] hover:bg-green-600">
              <Download className="mr-2 h-4 w-4" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* Revenue Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#22c55e]">
                ${totalRevenue.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">All time earnings</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Month</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#22c55e]">
                ${revenueData.slice(-30).reduce((sum, item) => sum + item.revenue, 0).toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">Last 30 days</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Transactions</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#22c55e]">{payments.length}</div>
              <p className="text-xs text-muted-foreground">Total transactions</p>
            </CardContent>
          </Card>
        </div>

        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
            <CardDescription>Daily revenue for the last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {revenueData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: any) => `$${value.toFixed(2)}`}
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc' }}
                    />
                    <Bar dataKey="revenue" fill="#22c55e" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500">
                  No revenue data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Transactions Table */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Latest payment activity</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading...</div>
            ) : payments.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No transactions yet</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell>
                          {new Date(payment.date).toLocaleString()}
                        </TableCell>
                        <TableCell className="capitalize">
                          {payment.type.replace('_', ' ')}
                        </TableCell>
                        <TableCell className="capitalize">{payment.method}</TableCell>
                        <TableCell className="font-medium text-[#22c55e]">
                          ${payment.amount.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={payment.status === 'completed' ? 'default' : 'secondary'}>
                            {payment.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}