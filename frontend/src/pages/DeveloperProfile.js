import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Plus, X } from "lucide-react";
import { API } from "@/App";

const DeveloperProfile = ({ user }) => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [newSkill, setNewSkill] = useState("");
  const [formData, setFormData] = useState({
    bio: "",
    skills: [],
    experience_level: "intermediate",
    hourly_rate: 50,
    availability: "available"
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/developers/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfile(response.data);
      setFormData({
        bio: response.data.bio || "",
        skills: response.data.skills || [],
        experience_level: response.data.experience_level || "intermediate",
        hourly_rate: response.data.hourly_rate || 50,
        availability: response.data.availability || "available"
      });
    } catch (error) {
      toast.error('Failed to fetch profile');
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API}/developers/profile`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Profile updated successfully!');
      setEditing(false);
      fetchProfile();
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !formData.skills.includes(newSkill.trim())) {
      setFormData({
        ...formData,
        skills: [...formData.skills, newSkill.trim()]
      });
      setNewSkill("");
    }
  };

  const handleRemoveSkill = (skill) => {
    setFormData({
      ...formData,
      skills: formData.skills.filter(s => s !== skill)
    });
  };

  if (!profile) {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-4">
          <Button variant="ghost" onClick={() => navigate('/developer/dashboard')} data-testid="back-to-dashboard-button">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 md:px-12 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold font-heading mb-2">Developer Profile</h1>
            <p className="text-slate-600">Manage your professional information and skills</p>
          </div>
          {!editing ? (
            <Button onClick={() => setEditing(true)} data-testid="edit-profile-button">Edit Profile</Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setEditing(false); fetchProfile(); }} data-testid="cancel-edit-button">
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={loading} data-testid="save-profile-button">
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {/* Stats Card */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <div className="text-sm text-slate-600 mb-1">Trust Score</div>
                  <div className="text-2xl font-bold" data-testid="profile-trust-score">{profile.trust_score}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-600 mb-1">Completed Projects</div>
                  <div className="text-2xl font-bold" data-testid="profile-completed-projects">{profile.completed_projects}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-600 mb-1">Response Time</div>
                  <div className="text-2xl font-bold">{profile.response_time}h</div>
                </div>
                <div>
                  <div className="text-sm text-slate-600 mb-1">Rating</div>
                  <div className="text-2xl font-bold">{profile.rating || 'N/A'}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bio */}
          <Card>
            <CardHeader>
              <CardTitle>Bio</CardTitle>
              <CardDescription>Tell clients about your expertise and experience</CardDescription>
            </CardHeader>
            <CardContent>
              {editing ? (
                <Textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  placeholder="Write a compelling bio about your skills and experience..."
                  rows={5}
                  data-testid="bio-textarea"
                />
              ) : (
                <p className="text-slate-700" data-testid="profile-bio">{profile.bio || 'No bio added yet.'}</p>
              )}
            </CardContent>
          </Card>

          {/* Skills */}
          <Card>
            <CardHeader>
              <CardTitle>Skills</CardTitle>
              <CardDescription>Add your technical skills to improve matching</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {formData.skills.length === 0 ? (
                    <p className="text-slate-600">No skills added yet.</p>
                  ) : (
                    formData.skills.map((skill, idx) => (
                      <Badge key={idx} variant="secondary" className="text-sm" data-testid={`skill-badge-${idx}`}>
                        {skill}
                        {editing && (
                          <button
                            onClick={() => handleRemoveSkill(skill)}
                            className="ml-2 hover:text-red-600"
                            data-testid={`remove-skill-${idx}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </Badge>
                    ))
                  )}
                </div>
                {editing && (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add a skill (e.g., React, Python)"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                      data-testid="skill-input"
                    />
                    <Button onClick={handleAddSkill} variant="outline" data-testid="add-skill-button">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Experience & Rate */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Experience Level</CardTitle>
              </CardHeader>
              <CardContent>
                {editing ? (
                  <Select
                    value={formData.experience_level}
                    onValueChange={(value) => setFormData({ ...formData, experience_level: value })}
                  >
                    <SelectTrigger data-testid="experience-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="junior">Junior</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="senior">Senior</SelectItem>
                      <SelectItem value="expert">Expert</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <Badge className="capitalize" data-testid="profile-experience-level">{profile.experience_level}</Badge>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Hourly Rate</CardTitle>
              </CardHeader>
              <CardContent>
                {editing ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xl">$</span>
                    <Input
                      type="number"
                      value={formData.hourly_rate}
                      onChange={(e) => setFormData({ ...formData, hourly_rate: parseFloat(e.target.value) })}
                      data-testid="hourly-rate-input"
                    />
                    <span className="text-slate-600">/hr</span>
                  </div>
                ) : (
                  <div className="text-2xl font-bold" data-testid="profile-hourly-rate">${profile.hourly_rate}/hr</div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Availability */}
          <Card>
            <CardHeader>
              <CardTitle>Availability</CardTitle>
            </CardHeader>
            <CardContent>
              {editing ? (
                <Select
                  value={formData.availability}
                  onValueChange={(value) => setFormData({ ...formData, availability: value })}
                >
                  <SelectTrigger data-testid="availability-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="busy">Busy</SelectItem>
                    <SelectItem value="unavailable">Unavailable</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Badge
                  className={
                    profile.availability === 'available'
                      ? 'bg-green-100 text-green-700'
                      : profile.availability === 'busy'
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-red-100 text-red-700'
                  }
                  data-testid="profile-availability"
                >
                  {profile.availability}
                </Badge>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default DeveloperProfile;