import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LogOut, Brain, Users, FileText, TrendingUp, DollarSign } from "lucide-react";
import { API } from "@/App";

const AdminDashboard = ({ user }) => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/admin/analytics`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnalytics(response.data);
    } catch (error) {
      toast.error('Failed to fetch analytics');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  if (!analytics) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Brain className="w-12 h-12 mx-auto mb-4 text-slate-400 animate-pulse" />
          <p className="text-slate-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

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
              <h1 className="text-xl font-bold font-heading">Admin Dashboard</h1>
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
        <div className="mb-8">
          <h2 className="text-3xl font-bold font-heading mb-2">Platform Analytics</h2>
          <p className="text-slate-600">Monitor platform performance and user activity</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription>Total Tickets</CardDescription>
                <FileText className="w-5 h-5 text-indigo-600" />
              </div>
              <CardTitle className="text-4xl" data-testid="total-tickets">{analytics.total_tickets}</CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription>Total Developers</CardDescription>
                <Users className="w-5 h-5 text-green-600" />
              </div>
              <CardTitle className="text-4xl" data-testid="total-developers">{analytics.total_developers}</CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription>Total Clients</CardDescription>
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <CardTitle className="text-4xl" data-testid="total-clients">{analytics.total_clients}</CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription>Avg Budget</CardDescription>
                <DollarSign className="w-5 h-5 text-yellow-600" />
              </div>
              <CardTitle className="text-4xl" data-testid="avg-budget">${analytics.average_budget}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Tickets by Status */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Tickets by Status</CardTitle>
            <CardDescription>Distribution of tickets across different stages</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(analytics.tickets_by_status).map(([status, count]) => (
                <div key={status} className="flex items-center justify-between" data-testid={`status-${status}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
                    <span className="font-medium capitalize">{status.replace('_', ' ')}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-48 bg-slate-200 rounded-full h-2">
                      <div
                        className="bg-indigo-500 h-2 rounded-full"
                        style={{
                          width: `${analytics.total_tickets > 0 ? (count / analytics.total_tickets) * 100 : 0}%`
                        }}
                      ></div>
                    </div>
                    <span className="font-bold w-12 text-right" data-testid={`count-${status}`}>{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Platform Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                Platform Health
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Completion Rate</span>
                  <span className="font-semibold">
                    {analytics.total_tickets > 0
                      ? Math.round(
                          (analytics.tickets_by_status.completed / analytics.total_tickets) * 100
                        )
                      : 0}
                    %
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Active Projects</span>
                  <span className="font-semibold">{analytics.tickets_by_status.in_progress || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Open Opportunities</span>
                  <span className="font-semibold">
                    {(analytics.tickets_by_status.open || 0) + (analytics.tickets_by_status.clarifying || 0)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-indigo-600" />
                AI System Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">AI Analysis Active</span>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                    Operational
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Matching Algorithm</span>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                    Active
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Fraud Detection</span>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                    Monitoring
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;