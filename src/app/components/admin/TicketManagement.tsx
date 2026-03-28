import { useEffect, useState } from 'react';
import { AdminLayout } from './AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { projectId } from '/utils/supabase/info';
import { MessageCircle, Send } from 'lucide-react';

interface Ticket {
  id: string;
  userId: string;
  subject: string;
  message: string;
  trackingNumber?: string;
  status: string;
  assignedTo: string | null;
  createdAt: string;
  replies: Array<{
    id: string;
    senderRole: string;
    message: string;
    createdAt: string;
  }>;
}

export function TicketManagement() {
  const { token, user } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-309c46c1`;

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const response = await fetch(`${API_URL}/support/tickets`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setTickets(data.tickets || []);
      }
    } catch (error) {
      console.error('Error fetching tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async (ticketId: string) => {
    const reply = replyText[ticketId];
    if (!reply || !reply.trim()) {
      toast.error('Please enter a reply message');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/support/tickets/${ticketId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ reply }),
      });

      if (!response.ok) {
        throw new Error('Failed to send reply');
      }

      toast.success('Reply sent successfully!');
      setReplyText({ ...replyText, [ticketId]: '' });
      await fetchTickets();
    } catch (error: any) {
      toast.error(error.message || 'Failed to send reply');
    }
  };

  const handleUpdateStatus = async (ticketId: string, status: string) => {
    try {
      const response = await fetch(`${API_URL}/support/tickets/${ticketId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error('Failed to update ticket status');
      }

      toast.success('Ticket status updated!');
      await fetchTickets();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update ticket');
    }
  };

  const handleAssign = async (ticketId: string) => {
    try {
      const response = await fetch(`${API_URL}/support/tickets/${ticketId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ assignedTo: user?.id }),
      });

      if (!response.ok) {
        throw new Error('Failed to assign ticket');
      }

      toast.success('Ticket assigned to you!');
      await fetchTickets();
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign ticket');
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      open: 'destructive',
      in_progress: 'default',
      resolved: 'default',
      closed: 'secondary',
    };
    return (
      <Badge variant={variants[status] || 'secondary'}>
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  const filteredTickets = filterStatus === 'all' 
    ? tickets 
    : tickets.filter(t => t.status === filterStatus);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Support Tickets</h1>
          <p className="text-gray-600">Manage customer support requests</p>
        </div>

        {/* Filter */}
        <Card>
          <CardHeader>
            <CardTitle>Filter Tickets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-w-xs">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tickets</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Tickets */}
        <Card>
          <CardHeader>
            <CardTitle>Tickets ({filteredTickets.length})</CardTitle>
            <CardDescription>Customer support requests</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading...</div>
            ) : filteredTickets.length === 0 ? (
              <div className="text-center py-8">
                <MessageCircle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No tickets found</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTickets.map((ticket) => (
                  <div key={ticket.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">{ticket.subject}</h3>
                        <div className="text-sm text-gray-600 flex items-center gap-2 mt-1">
                          <span>Created: {new Date(ticket.createdAt).toLocaleString()}</span>
                          {ticket.trackingNumber && (
                            <>
                              <span>•</span>
                              <span>Tracking: {ticket.trackingNumber}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(ticket.status)}
                        {!ticket.assignedTo && (
                          <Button
                            size="sm"
                            onClick={() => handleAssign(ticket.id)}
                            className="bg-[#22c55e] hover:bg-green-600"
                          >
                            Assign to Me
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="bg-gray-50 p-3 rounded mb-3">
                      <p className="text-sm text-gray-700">{ticket.message}</p>
                    </div>

                    {/* Replies */}
                    {ticket.replies && ticket.replies.length > 0 && (
                      <div className="space-y-2 mb-3 ml-4 border-l-2 border-gray-200 pl-4">
                        {ticket.replies.map((reply) => (
                          <div key={reply.id} className="bg-white p-3 rounded border">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant={reply.senderRole === 'admin' ? 'default' : 'secondary'}>
                                {reply.senderRole === 'admin' ? 'Support Team' : 'Customer'}
                              </Badge>
                              <span className="text-xs text-gray-500">
                                {new Date(reply.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-sm text-gray-700">{reply.message}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-col sm:flex-row gap-2 mt-3 pt-3 border-t">
                      <Select
                        value={ticket.status}
                        onValueChange={(value) => handleUpdateStatus(ticket.id, value)}
                      >
                        <SelectTrigger className="w-full sm:w-[180px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                        </SelectContent>
                      </Select>

                      {ticket.status !== 'closed' && (
                        <div className="flex gap-2 flex-1">
                          <Input
                            placeholder="Type your reply..."
                            value={replyText[ticket.id] || ''}
                            onChange={(e) => setReplyText({ ...replyText, [ticket.id]: e.target.value })}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleReply(ticket.id);
                              }
                            }}
                          />
                          <Button 
                            onClick={() => handleReply(ticket.id)}
                            className="bg-[#22c55e] hover:bg-green-600"
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
