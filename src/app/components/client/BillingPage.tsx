import { useState, useEffect } from 'react';
import { ClientLayout } from './ClientLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { projectId } from '/utils/supabase/info';
import { CreditCard, Plus, Download } from 'lucide-react';
import jsPDF from 'jspdf';

interface Payment {
  id: string;
  amount: number;
  method: string;
  type: string;
  status: string;
  date: string;
  shipmentId?: string;
}

export function BillingPage() {
  const { user, token, refreshUser } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [addFundsAmount, setAddFundsAmount] = useState('');
  const [isAddingFunds, setIsAddingFunds] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-309c46c1`;

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      const response = await fetch(`${API_URL}/payments/user`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setPayments(data.payments || []);
      }
    } catch (error) {
      console.error('Error fetching payments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddFunds = async () => {
    const amount = parseFloat(addFundsAmount);
    
    if (!amount || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setIsAddingFunds(true);

    try {
      // In production, you would integrate with Stripe here
      // For now, we'll simulate a successful payment
      
      const response = await fetch(`${API_URL}/payments/add-funds`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount,
          paymentMethodId: 'pm_simulated',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to add funds');
      }

      const data = await response.json();
      toast.success(`Successfully added $${amount.toFixed(2)} to your balance`);
      await refreshUser();
      await fetchPayments();
      setAddFundsAmount('');
      setDialogOpen(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to add funds');
    } finally {
      setIsAddingFunds(false);
    }
  };

  const downloadInvoice = (payment: Payment) => {
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text('ShipExpress Invoice', 20, 20);
    
    doc.setFontSize(12);
    doc.text(`Invoice ID: ${payment.id}`, 20, 35);
    doc.text(`Date: ${new Date(payment.date).toLocaleDateString()}`, 20, 42);
    doc.text(`Type: ${payment.type}`, 20, 49);
    doc.text(`Method: ${payment.method}`, 20, 56);
    doc.text(`Status: ${payment.status}`, 20, 63);
    
    doc.setFontSize(16);
    doc.text(`Amount: $${payment.amount.toFixed(2)}`, 20, 80);
    
    doc.save(`invoice-${payment.id}.pdf`);
    toast.success('Invoice downloaded!');
  };

  return (
    <ClientLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#333366]">Billing & Payments</h1>
            <p className="text-gray-600">Manage your account balance and payment history</p>
          </div>
          {user?.accountType === 'business' && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-[#CC0000] hover:bg-red-700">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Funds
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Funds to Account</DialogTitle>
                  <DialogDescription>
                    Add money to your account balance for quick shipment payments
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div>
                    <Label htmlFor="amount">Amount (USD)</Label>
                    <Input
                      id="amount"
                      type="number"
                      placeholder="0.00"
                      value={addFundsAmount}
                      onChange={(e) => setAddFundsAmount(e.target.value)}
                      step="0.01"
                      min="0"
                    />
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <CreditCard className="h-4 w-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Payment Method</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      Card payment via Stripe (Simulated for demo)
                    </p>
                  </div>
                  <Button 
                    onClick={handleAddFunds} 
                    disabled={isAddingFunds}
                    className="w-full bg-[#CC0000] hover:bg-red-700"
                  >
                    {isAddingFunds ? 'Processing...' : 'Add Funds'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {user?.accountType === 'business' && (
          <Card className="border-[#CC0000]">
            <CardHeader>
              <CardTitle className="text-[#333366]">Account Balance</CardTitle>
              <CardDescription>Your current available balance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-[#333366]">
                ${user.balance?.toFixed(2)}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-[#333366]">Payment History</CardTitle>
            <CardDescription>All transactions and invoices</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading...</div>
            ) : payments.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No payment history yet
              </div>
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
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell>
                          {new Date(payment.date).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="capitalize">
                          {payment.type.replace('_', ' ')}
                        </TableCell>
                        <TableCell className="capitalize">{payment.method}</TableCell>
                        <TableCell className="font-medium">
                          ${payment.amount.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={payment.status === 'completed' ? 'default' : 'secondary'}
                          >
                            {payment.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => downloadInvoice(payment)}
                          >
                            <Download className="h-4 w-4 mr-1" />
                            Invoice
                          </Button>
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
    </ClientLayout>
  );
}
