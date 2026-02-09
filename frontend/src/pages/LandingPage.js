import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sparkles, Zap, Shield, TrendingUp, Users, Brain } from "lucide-react";

const LandingPage = ({ user }) => {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    if (user) {
      if (user.role === 'client') navigate('/client/dashboard');
      else if (user.role === 'developer') navigate('/developer/dashboard');
      else if (user.role === 'admin') navigate('/admin/dashboard');
    } else {
      navigate('/auth');
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-xl border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-500 rounded-lg flex items-center justify-center">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold font-heading tracking-tight">SolveX AI</span>
          </div>
          <div className="flex items-center gap-4">
            {user ? (
              <Button onClick={handleGetStarted} data-testid="dashboard-button">
                Go to Dashboard
              </Button>
            ) : (
              <Button onClick={() => navigate('/auth')} data-testid="signin-button">
                Sign In
              </Button>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 md:pb-32 px-6 md:px-12">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-4xl"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 rounded-full mb-8">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-medium text-indigo-600">AI-Powered Intelligence</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[0.9] mb-8">
              SolveX 
              <br />
              <span className="bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent">
                Powered by AI
              </span>
            </h1>
            <p className="text-lg leading-relaxed text-slate-600 max-w-2xl mb-10">
              Our intelligent platform understands your technical problems, matches the perfect developer,
              and manages the entire workflow. Stop searching, start building.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button
                size="lg"
                onClick={handleGetStarted}
                className="h-12 px-8 bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/20"
                data-testid="get-started-button"
              >
                Get Started
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-8"
                data-testid="learn-more-button"
              >
                Learn More
              </Button>
            </div>
          </motion.div>

          {/* Hero Image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-16 rounded-2xl overflow-hidden border border-slate-200 shadow-2xl"
          >
            <img
              src="https://images.unsplash.com/photo-1748346918817-0b1b6b2f9bab?crop=entropy&cs=srgb&fm=jpg&q=85"
              alt="AI Platform"
              className="w-full h-[500px] object-cover"
            />
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 md:py-32 px-6 md:px-12 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-semibold tracking-tight mb-4">
              AI-Powered Features
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Intelligence at every step of your project lifecycle
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: Brain,
                title: "AI Problem Clarifier",
                description: "Our AI understands vague descriptions and asks smart follow-up questions to structure your requirements."
              },
              {
                icon: Zap,
                title: "Smart Matching",
                description: "Advanced algorithm matches developers based on skills, trust score, availability, and past performance."
              },
              {
                icon: Shield,
                title: "Escrow Protection",
                description: "Secure payment system that releases funds only when work is completed to your satisfaction."
              },
              {
                icon: TrendingUp,
                title: "Trust Scoring",
                description: "Dynamic trust scores based on completion rate, ratings, communication speed, and project quality."
              },
              {
                icon: Users,
                title: "Team Assembly",
                description: "For complex projects, AI suggests the optimal team composition across different specializations."
              },
              {
                icon: Sparkles,
                title: "AI Budget Advisor",
                description: "Get realistic pricing recommendations and simplified solutions if your budget is tight."
              }
            ].map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                viewport={{ once: true }}
                className="bg-white border border-slate-200 rounded-xl p-8 hover:shadow-lg transition-shadow duration-200"
                data-testid={`feature-card-${idx}`}
              >
                <div className="w-12 h-12 bg-indigo-50 rounded-lg flex items-center justify-center mb-6">
                  <feature.icon className="w-6 h-6 text-indigo-600" />
                </div>
                <h3 className="text-2xl font-medium mb-3">{feature.title}</h3>
                <p className="text-slate-600 leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 md:py-32 px-6 md:px-12">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="bg-gradient-to-r from-indigo-500 to-violet-500 rounded-2xl p-12 md:p-16 text-center text-white"
            data-testid="cta-section"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Ready to Experience SolveX Ai?
            </h2>
            <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
              Join thousands of clients and developers who trust our AI to manage their projects efficiently.
            </p>
            <Button
              size="lg"
              onClick={handleGetStarted}
              className="h-12 px-8 bg-white text-indigo-600 hover:bg-slate-50"
              data-testid="cta-get-started-button"
            >
              Get Started Now
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 md:px-12 border-t border-slate-200">
        <div className="max-w-7xl mx-auto text-center text-slate-600">
          <p>© 2026 SolveX Ai System. Powered by Intelligence.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;