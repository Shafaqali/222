import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Sparkles, Clock, DollarSign, LogOut, Brain } from "lucide-react";
import { API } from "@/App";

const ClientDashboard = ({ user }) => {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newTicket, setNewTicket] = useState({
    title: "",
    description: "",
    budget: "",
    urgent: false
  });

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/tickets`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTickets(response.data);
    } catch (error) {
      toast.error('Failed to fetch tickets');
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const ticketData = {
        ...newTicket,
        budget: newTicket.budget ? parseFloat(newTicket.budget) : null
      };
      const response = await axios.post(`${API}/tickets`, ticketData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Ticket created! AI is analyzing your problem...');
      setTickets([response.data, ...tickets]);
      setDialogOpen(false);
      setNewTicket({ title: "", description: "", budget: "", urgent: false });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create ticket');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const getStatusColor = (status) => {
    const colors = {
      open: 'bg-green-100 text-green-700',
      clarifying: 'bg-blue-100 text-blue-700',
      matched: 'bg-purple-100 text-purple-700',
      in_progress: 'bg-yellow-100 text-yellow-700',
      completed: 'bg-gray-100 text-gray-700'
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getComplexityColor = (complexity) => {
    const colors = {
      low: 'bg-green-50 text-green-600',
      medium: 'bg-yellow-50 text-yellow-600',
      high: 'bg-red-50 text-red-600'
    };
    return colors[complexity] || 'bg-gray-50 text-gray-600';
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-[1920px] mx-auto px-4 md:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-500 rounded-lg flex items-center justify-center">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-heading">Client Dashboard</h1>
              <p className="text-sm text-slate-600">Welcome, {user?.name}</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout} data-testid="logout-button">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1920px] mx-auto px-4 md:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Total Tickets</CardDescription>
              <CardTitle className="text-3xl" data-testid="total-tickets">{tickets.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>In Progress</CardDescription>
              <CardTitle className="text-3xl" data-testid="in-progress-tickets">
                {tickets.filter(t => t.status === 'in_progress').length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Completed</CardDescription>
              <CardTitle className="text-3xl" data-testid="completed-tickets">
                {tickets.filter(t => t.status === 'completed').length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Avg. Budget</CardDescription>
              <CardTitle className="text-3xl" data-testid="avg-budget">
                ${tickets.filter(t => t.budget).length > 0
                  ? Math.round(tickets.filter(t => t.budget).reduce((sum, t) => sum + t.budget, 0) / tickets.filter(t => t.budget).length)
                  : 0}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Create Ticket Button */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold font-heading">My Tickets</h2>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-testid="create-ticket-button">
                <Plus className="w-4 h-4" />
                Create Ticket
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Create New Ticket</DialogTitle>
                <DialogDescription>
                  Describe your technical problem. Our AI will analyze it and match you with the best developer.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateTicket} className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="title">Problem Title</Label>
                  <Input
                    id="title"
                    placeholder="e.g., My website is not loading"
                    value={newTicket.title}
                    onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
                    required
                    data-testid="ticket-title-input"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Detailed Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe the issue in detail. The more information you provide, the better our AI can help..."
                    rows={5}
                    value={newTicket.description}
                    onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                    required
                    data-testid="ticket-description-input"
                  />
                </div>
                <div>
                  <Label htmlFor="budget">Budget (Optional)</Label>
                  <Input
                    id="budget"
                    type="number"
                    placeholder="e.g., 500"
                    value={newTicket.budget}
                    onChange={(e) => setNewTicket({ ...newTicket, budget: e.target.value })}
                    data-testid="ticket-budget-input"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="urgent"
                    checked={newTicket.urgent}
                    onChange={(e) => setNewTicket({ ...newTicket, urgent: e.target.checked })}
                    className="w-4 h-4"
                    data-testid="ticket-urgent-checkbox"
                  />
                  <Label htmlFor="urgent" className="cursor-pointer">Mark as Urgent</Label>
                </div>
                <Button type="submit" className="w-full" disabled={loading} data-testid="submit-ticket-button">
                  {loading ? 'Creating...' : 'Create Ticket'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Tickets List */}
        <div className="space-y-4">
          {tickets.length === 0 ? (
            <Card className="p-12 text-center">
              <Sparkles className="w-12 h-12 mx-auto mb-4 text-slate-400" />
              <h3 className="text-xl font-semibold mb-2">No tickets yet</h3>
              <p className="text-slate-600 mb-6">Create your first ticket to get started with AI-powered matching</p>
              <Button onClick={() => setDialogOpen(true)} data-testid="empty-state-create-button">
                <Plus className="w-4 h-4 mr-2" />
                Create Ticket
              </Button>
            </Card>
          ) : (
            tickets.map((ticket, idx) => (
              <motion.div
                key={ticket.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                  data-testid={`ticket-card-${idx}`}
                >
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={getStatusColor(ticket.status)} data-testid={`ticket-status-${idx}`}>
                            {ticket.status.replace('_', ' ')}
                          </Badge>
                          {ticket.complexity && (
                            <Badge className={getComplexityColor(ticket.complexity)} data-testid={`ticket-complexity-${idx}`}>
                              {ticket.complexity}
                            </Badge>
                          )}
                          {ticket.urgent && <Badge variant="destructive">Urgent</Badge>}
                        </div>
                        <CardTitle className="mb-2">{ticket.title}</CardTitle>
                        <CardDescription className="line-clamp-2">{ticket.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {new Date(ticket.created_at).toLocaleDateString()}
                      </div>
                      {ticket.budget && (
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          ${ticket.budget}
                        </div>
                      )}
                      {ticket.ai_analysis && (
                        <div className="flex items-center gap-1 text-indigo-600">
                          <Sparkles className="w-4 h-4" />
                          AI Analyzed
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      </main>
    </div>
  );
};

export default ClientDashboard;