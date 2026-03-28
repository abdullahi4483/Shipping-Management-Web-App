import { useState, useEffect } from 'react';
import { ClientLayout } from './ClientLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { projectId } from '/utils/supabase/info';
import { Plus, MessageCircle, HelpCircle } from 'lucide-react';

interface Ticket {
  id: string;
  subject: string;
  message: string;
  trackingNumber?: string;
  status: string;
  createdAt: string;
  replies: Array<{
    id: string;
    senderRole: string;
    message: string;
    createdAt: string;
  }>;
}

export function SupportPage() {
  const { token } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    message: '',
    trackingNumber: '',
  });
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/support/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Failed to create ticket');
      }

      toast.success('Support ticket created successfully!');
      setFormData({ subject: '', message: '', trackingNumber: '' });
      setDialogOpen(false);
      await fetchTickets();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create ticket');
    } finally {
      setIsSubmitting(false);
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

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      open: 'default',
      in_progress: 'secondary',
      resolved: 'default',
      closed: 'secondary',
    };
    return <Badge variant={variants[status] || 'secondary'}>{status.replace('_', ' ')}</Badge>;
  };

  const faqs = [
    {
      question: 'How do I track my package?',
      answer: 'You can track your package by entering your tracking number on the Track page or directly from your dashboard. You\'ll see real-time updates and a map showing your package location.',
    },
    {
      question: 'What shipping speeds are available?',
      answer: 'We offer three shipping speeds: Standard (5-7 business days), Priority (2-3 business days), and Express (1-2 business days).',
    },
    {
      question: 'How do I add funds to my account?',
      answer: 'Business account holders can add funds from the Billing page. Click "Add Funds" and enter the amount you want to add. Funds will be immediately available after payment.',
    },
    {
      question: 'What if my package is lost or damaged?',
      answer: 'All shipments are fully insured. If your package is lost or damaged, please create a support ticket with your tracking number and we\'ll investigate and resolve the issue.',
    },
    {
      question: 'Can I cancel a shipment?',
      answer: 'You can cancel a shipment before it\'s picked up. Please contact support immediately with your tracking number to request cancellation.',
    },
  ];

  return (
    <ClientLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#333366]">Support</h1>
            <p className="text-gray-600">Get help with your shipments</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#CC0000] hover:bg-red-700">
                <Plus className="mr-2 h-4 w-4" />
                New Ticket
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[95vw] sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Support Ticket</DialogTitle>
                <DialogDescription>
                  Describe your issue and we'll get back to you as soon as possible
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateTicket} className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="subject">Subject *</Label>
                  <Input
                    id="subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    required
                    placeholder="Brief description of your issue"
                  />
                </div>
                <div>
                  <Label htmlFor="trackingNumber">Tracking Number (Optional)</Label>
                  <Input
                    id="trackingNumber"
                    value={formData.trackingNumber}
                    onChange={(e) => setFormData({ ...formData, trackingNumber: e.target.value })}
                    placeholder="TRK123456"
                  />
                </div>
                <div>
                  <Label htmlFor="message">Message *</Label>
                  <Textarea
                    id="message"
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                    rows={5}
                    placeholder="Provide details about your issue..."
                  />
                </div>
                <Button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="w-full bg-[#CC0000] hover:bg-red-700"
                >
                  {isSubmitting ? 'Creating...' : 'Create Ticket'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* FAQ Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-[#333366]" />
              <CardTitle className="text-[#333366]">Frequently Asked Questions</CardTitle>
            </div>
            <CardDescription>Quick answers to common questions</CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((faq, idx) => (
                <AccordionItem key={idx} value={`item-${idx}`}>
                  <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                  <AccordionContent className="text-gray-600">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>

        {/* Support Tickets */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-[#333366]" />
              <CardTitle className="text-[#333366]">My Support Tickets</CardTitle>
            </div>
            <CardDescription>Track and manage your support requests</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading...</div>
            ) : tickets.length === 0 ? (
              <div className="text-center py-8">
                <MessageCircle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 mb-4">No support tickets yet</p>
                <Button 
                  onClick={() => setDialogOpen(true)}
                  className="bg-[#CC0000] hover:bg-red-700"
                >
                  Create Your First Ticket
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {tickets.map((ticket) => (
                  <div key={ticket.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-[#333366]">{ticket.subject}</h3>
                        <div className="text-sm text-gray-600 flex items-center gap-2 mt-1">
                          <span>Created: {new Date(ticket.createdAt).toLocaleDateString()}</span>
                          {ticket.trackingNumber && (
                            <>
                              <span>•</span>
                              <span>Tracking: {ticket.trackingNumber}</span>
                            </>
                          )}
                        </div>
                      </div>
                      {getStatusBadge(ticket.status)}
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
                                {reply.senderRole === 'admin' ? 'Support Team' : 'You'}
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

                    {/* Reply Input */}
                    {ticket.status !== 'closed' && (
                      <div className="flex gap-2 mt-3">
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
                          className="bg-[#CC0000] hover:bg-red-700"
                        >
                          Send
                        </Button>
                      </div>
                    )}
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
