import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Brain, DollarSign, Clock, Sparkles, Award, CheckCircle } from "lucide-react";
import { API } from "@/App";

const TicketDetail = ({ user }) => {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [matchedDevelopers, setMatchedDevelopers] = useState([]);
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bidDialogOpen, setBidDialogOpen] = useState(false);
  const [bidData, setBidData] = useState({
    proposed_price: "",
    proposed_timeline: "",
    message: ""
  });

  useEffect(() => {
    fetchTicket();
    fetchBids();
  }, [ticketId]);

  const fetchTicket = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/tickets/${ticketId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTicket(response.data);
      
      // Fetch matched developers for clients
      if (user?.role === 'client') {
        fetchMatchedDevelopers();
      }
    } catch (error) {
      toast.error('Failed to fetch ticket');
    }
  };

  const fetchMatchedDevelopers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/developers/match/${ticketId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMatchedDevelopers(response.data);
    } catch (error) {
      console.error('Failed to fetch matched developers');
    }
  };

  const fetchBids = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/bids/ticket/${ticketId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBids(response.data);
    } catch (error) {
      console.error('Failed to fetch bids');
    }
  };

  const handleSubmitBid = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const data = {
        ticket_id: ticketId,
        proposed_price: parseFloat(bidData.proposed_price),
        proposed_timeline: bidData.proposed_timeline,
        message: bidData.message
      };
      await axios.post(`${API}/bids`, data, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Bid submitted successfully!');
      setBidDialogOpen(false);
      setBidData({ proposed_price: "", proposed_timeline: "", message: "" });
      fetchBids();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit bid');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptBid = async (bid) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/escrow/create`, {
        ticket_id: ticketId,
        bid_id: bid.id,
        amount: bid.proposed_price
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Bid accepted! Escrow created.');
      fetchTicket();
      fetchBids();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to accept bid');
    } finally {
      setLoading(false);
    }
  };

  const handleReleasePayment = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      // Find escrow for this ticket
      const escrowResponse = await axios.get(`${API}/escrow/ticket/${ticketId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (escrowResponse.data && escrowResponse.data.length > 0) {
        const escrow = escrowResponse.data[0];
        await axios.post(`${API}/escrow/${escrow.id}/release`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Payment released successfully!');
        fetchTicket();
      }
    } catch (error) {
      toast.error('Failed to release payment');
    } finally {
      setLoading(false);
    }
  };

  if (!ticket) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Brain className="w-12 h-12 mx-auto mb-4 text-slate-400 animate-pulse" />
          <p className="text-slate-600">Loading ticket details...</p>
        </div>
      </div>
    );
  }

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
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-4">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-2" data-testid="back-button">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge className={getStatusColor(ticket.status)} data-testid="ticket-status">
                  {ticket.status.replace('_', ' ')}
                </Badge>
                {ticket.complexity && (
                  <Badge className={getComplexityColor(ticket.complexity)} data-testid="ticket-complexity">
                    {ticket.complexity}
                  </Badge>
                )}
                {ticket.urgent && <Badge variant="destructive">Urgent</Badge>}
              </div>
              <h1 className="text-3xl font-bold font-heading mb-2" data-testid="ticket-title">{ticket.title}</h1>
              <p className="text-slate-600">Posted by {ticket.client_name} on {new Date(ticket.created_at).toLocaleDateString()}</p>
            </div>
            {user?.role === 'developer' && ['open', 'clarifying'].includes(ticket.status) && (
              <Dialog open={bidDialogOpen} onOpenChange={setBidDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="submit-bid-button">
                    Submit Bid
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Submit Your Bid</DialogTitle>
                    <DialogDescription>Propose your price and timeline for this project</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmitBid} className="space-y-4 mt-4">
                    <div>
                      <Label htmlFor="price">Proposed Price ($)</Label>
                      <Input
                        id="price"
                        type="number"
                        placeholder="500"
                        value={bidData.proposed_price}
                        onChange={(e) => setBidData({ ...bidData, proposed_price: e.target.value })}
                        required
                        data-testid="bid-price-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="timeline">Timeline</Label>
                      <Input
                        id="timeline"
                        placeholder="e.g., 3-5 days"
                        value={bidData.proposed_timeline}
                        onChange={(e) => setBidData({ ...bidData, proposed_timeline: e.target.value })}
                        required
                        data-testid="bid-timeline-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="message">Cover Message</Label>
                      <Textarea
                        id="message"
                        placeholder="Explain your approach and why you're the best fit..."
                        rows={4}
                        value={bidData.message}
                        onChange={(e) => setBidData({ ...bidData, message: e.target.value })}
                        required
                        data-testid="bid-message-input"
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={loading} data-testid="submit-bid-form-button">
                      {loading ? 'Submitting...' : 'Submit Bid'}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 md:px-12 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <Card>
              <CardHeader>
                <CardTitle>Problem Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-slate-700" data-testid="ticket-description">{ticket.description}</p>
              </CardContent>
            </Card>

            {/* AI Analysis */}
            {ticket.ai_analysis && (
              <Card className="border-indigo-200 bg-indigo-50/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-indigo-600" />
                    AI Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {ticket.ai_analysis.root_cause_analysis && (
                    <div>
                      <h4 className="font-semibold mb-2">Root Cause Analysis</h4>
                      <p className="text-slate-700" data-testid="ai-root-cause">{ticket.ai_analysis.root_cause_analysis}</p>
                    </div>
                  )}
                  {ticket.ai_analysis.recommended_approach && (
                    <div>
                      <h4 className="font-semibold mb-2">Recommended Approach</h4>
                      <p className="text-slate-700" data-testid="ai-recommended-approach">{ticket.ai_analysis.recommended_approach}</p>
                    </div>
                  )}
                  {ticket.ai_analysis.required_skills && ticket.ai_analysis.required_skills.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2">Required Skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {ticket.ai_analysis.required_skills.map((skill, i) => (
                          <Badge key={i} variant="secondary" data-testid={`ai-skill-${i}`}>{skill}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {ticket.ai_analysis.clarification_questions && ticket.ai_analysis.clarification_questions.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2 text-blue-700">AI Clarification Questions</h4>
                      <ul className="space-y-2">
                        {ticket.ai_analysis.clarification_questions.map((q, i) => (
                          <li key={i} className="text-slate-700 flex items-start gap-2" data-testid={`ai-question-${i}`}>
                            <span className="text-blue-600 font-semibold">?</span>
                            {q}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Bids */}
            {bids.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Developer Bids ({bids.length})</CardTitle>
                  <CardDescription>Review proposals from interested developers</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {bids.map((bid, idx) => (
                    <div key={bid.id} className="border border-slate-200 rounded-lg p-4" data-testid={`bid-card-${idx}`}>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-semibold text-lg">{bid.developer_name}</h4>
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <Award className="w-4 h-4" />
                            Trust Score: {bid.developer_trust_score}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-green-600" data-testid={`bid-price-${idx}`}>${bid.proposed_price}</div>
                          <div className="text-sm text-slate-600">{bid.proposed_timeline}</div>
                        </div>
                      </div>
                      <p className="text-slate-700 mb-3">{bid.message}</p>
                      <div className="flex items-center gap-2">
                        <Badge className={bid.status === 'accepted' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}>
                          {bid.status}
                        </Badge>
                        {user?.role === 'client' && bid.status === 'pending' && ticket.status !== 'in_progress' && (
                          <Button
                            size="sm"
                            onClick={() => handleAcceptBid(bid)}
                            disabled={loading}
                            data-testid={`accept-bid-button-${idx}`}
                          >
                            Accept Bid
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Matched Developers (for clients) */}
            {user?.role === 'client' && matchedDevelopers.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-600" />
                    AI-Matched Developers
                  </CardTitle>
                  <CardDescription>Top developers matched for your project</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {matchedDevelopers.slice(0, 5).map((dev, idx) => (
                    <div key={dev.developer_id} className="border border-slate-200 rounded-lg p-4" data-testid={`matched-dev-${idx}`}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-semibold text-lg mb-2">{dev.name}</h4>
                          <div className="flex flex-wrap gap-2 mb-2">
                            {dev.skills.slice(0, 4).map((skill, i) => (
                              <Badge key={i} variant="secondary" className="text-xs">{skill}</Badge>
                            ))}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-slate-600">
                            <span>Trust: {dev.trust_score}</span>
                            <span>•</span>
                            <span>{dev.experience_level}</span>
                            <span>•</span>
                            <span>${dev.hourly_rate}/hr</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-indigo-600">{dev.match_score}%</div>
                          <div className="text-xs text-slate-600">Match Score</div>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 mt-2">{dev.match_reason}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Project Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {ticket.budget && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Budget</span>
                    <span className="font-semibold text-xl" data-testid="ticket-budget">${ticket.budget}</span>
                  </div>
                )}
                {ticket.ai_analysis?.estimated_hours && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Estimated Hours</span>
                    <span className="font-semibold">{ticket.ai_analysis.estimated_hours}h</span>
                  </div>
                )}
                <Separator />
                <div>
                  <span className="text-slate-600 block mb-2">Category</span>
                  <Badge>{ticket.category || 'Uncategorized'}</Badge>
                </div>
                {ticket.status === 'in_progress' && user?.role === 'client' && (
                  <Button
                    className="w-full"
                    onClick={handleReleasePayment}
                    disabled={loading}
                    data-testid="release-payment-button"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Mark Complete & Release Payment
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default TicketDetail;