import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LogOut, Brain, Settings, DollarSign, TrendingUp, Award } from "lucide-react";
import { API } from "@/App";

const DeveloperDashboard = ({ user }) => {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    fetchTickets();
    fetchProfile();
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

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/developers/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfile(response.data);
    } catch (error) {
      console.error('Failed to fetch profile');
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

  const availableTickets = tickets.filter(t => ['open', 'clarifying'].includes(t.status));
  const myTickets = tickets.filter(t => t.assigned_developer_id === user?.id);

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
              <h1 className="text-xl font-bold font-heading">Developer Dashboard</h1>
              <p className="text-sm text-slate-600">Welcome, {user?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => navigate('/developer/profile')} data-testid="profile-button">
              <Settings className="w-4 h-4 mr-2" />
              Profile
            </Button>
            <Button variant="outline" onClick={handleLogout} data-testid="logout-button">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1920px] mx-auto px-4 md:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Trust Score</CardDescription>
              <div className="flex items-center gap-2">
                <CardTitle className="text-3xl" data-testid="trust-score">
                  {profile?.trust_score || 50}
                </CardTitle>
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Completed Projects</CardDescription>
              <div className="flex items-center gap-2">
                <CardTitle className="text-3xl" data-testid="completed-projects">
                  {profile?.completed_projects || 0}
                </CardTitle>
                <Award className="w-5 h-5 text-indigo-600" />
              </div>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Hourly Rate</CardDescription>
              <div className="flex items-center gap-2">
                <CardTitle className="text-3xl" data-testid="hourly-rate">
                  ${profile?.hourly_rate || 50}
                </CardTitle>
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Active Projects</CardDescription>
              <CardTitle className="text-3xl" data-testid="active-projects">{myTickets.length}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Available Opportunities */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold font-heading mb-4">Available Opportunities</h2>
          {availableTickets.length === 0 ? (
            <Card className="p-12 text-center">
              <Brain className="w-12 h-12 mx-auto mb-4 text-slate-400" />
              <h3 className="text-xl font-semibold mb-2">No opportunities available</h3>
              <p className="text-slate-600">Check back later for new projects</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {availableTickets.map((ticket, idx) => (
                <motion.div
                  key={ticket.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card
                    className="hover:shadow-md transition-shadow cursor-pointer h-full"
                    onClick={() => navigate(`/tickets/${ticket.id}`)}
                    data-testid={`opportunity-card-${idx}`}
                  >
                    <CardHeader>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={getStatusColor(ticket.status)}>{ticket.status.replace('_', ' ')}</Badge>
                        {ticket.complexity && (
                          <Badge className={getComplexityColor(ticket.complexity)}>{ticket.complexity}</Badge>
                        )}
                        {ticket.urgent && <Badge variant="destructive">Urgent</Badge>}
                      </div>
                      <CardTitle className="mb-2">{ticket.title}</CardTitle>
                      <CardDescription className="line-clamp-2">{ticket.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {ticket.budget && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600">Budget</span>
                            <span className="font-semibold text-green-600">${ticket.budget}</span>
                          </div>
                        )}
                        {ticket.ai_analysis?.estimated_hours && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600">Est. Hours</span>
                            <span className="font-semibold">{ticket.ai_analysis.estimated_hours}h</span>
                          </div>
                        )}
                        {ticket.ai_analysis?.required_skills && ticket.ai_analysis.required_skills.length > 0 && (
                          <div>
                            <span className="text-sm text-slate-600 block mb-1">Required Skills</span>
                            <div className="flex flex-wrap gap-1">
                              {ticket.ai_analysis.required_skills.slice(0, 3).map((skill, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">{skill}</Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* My Active Projects */}
        {myTickets.length > 0 && (
          <div>
            <h2 className="text-2xl font-semibold font-heading mb-4">My Active Projects</h2>
            <div className="space-y-4">
              {myTickets.map((ticket, idx) => (
                <Card
                  key={ticket.id}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                  data-testid={`my-project-card-${idx}`}
                >
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={getStatusColor(ticket.status)}>{ticket.status.replace('_', ' ')}</Badge>
                          {ticket.complexity && (
                            <Badge className={getComplexityColor(ticket.complexity)}>{ticket.complexity}</Badge>
                          )}
                        </div>
                        <CardTitle className="mb-2">{ticket.title}</CardTitle>
                        <CardDescription>Client: {ticket.client_name}</CardDescription>
                      </div>
                      {ticket.budget && (
                        <div className="text-right">
                          <div className="text-2xl font-bold text-green-600">${ticket.budget}</div>
                        </div>
                      )}
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default DeveloperDashboard;