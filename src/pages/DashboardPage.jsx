import { useState, useEffect } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BarChart3, TrendingUp, Users, Award, Calendar, MessageCircle,
  Target, Clock, Star, Activity, ArrowUp, ArrowDown, Zap
} from 'lucide-react';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import Card from '../components/shared/Card';
import Button from '../components/shared/Button';
import { ANIMATION } from '../utils/DesignSystem';
import { formatDistanceToNow } from 'date-fns';

function DashboardPage() {
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    requestsCreated: 0,
    requestsHelped: 0,
    totalKarma: 0,
    activeSessions: 0,
    completedSessions: 0,
    totalMessages: 0,
    badgesEarned: 0,
    currentStreak: 0,
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [topSkills, setTopSkills] = useState([]);
  const [weeklyProgress, setWeeklyProgress] = useState({
    helpGiven: 0,
    helpReceived: 0,
    change: 0
  });

  useEffect(() => {
    if (!user) return;

    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        // Fetch user data
        const userDoc = await getDocs(query(collection(db, 'users'), where('__name__', '==', user.uid), limit(1)));
        const userData = userDoc.docs[0]?.data();

        // Fetch requests created by user
        const requestsQuery = query(
          collection(db, 'requests'),
          where('userId', '==', user.uid)
        );
        const requestsSnapshot = await getDocs(requestsQuery);
        const requestsCreated = requestsSnapshot.size;

        // Fetch requests helped (where user is acceptedHelperId)
        const helpedQuery = query(
          collection(db, 'requests'),
          where('acceptedHelperId', '==', user.uid)
        );
        const helpedSnapshot = await getDocs(helpedQuery);
        const requestsHelped = helpedSnapshot.size;

        // Count completed sessions
        const completedQuery = query(
          collection(db, 'requests'),
          where('acceptedHelperId', '==', user.uid),
          where('status', '==', 'completed')
        );
        const completedSnapshot = await getDocs(completedQuery);
        const completedSessions = completedSnapshot.size;

        // Count active sessions
        const activeQuery = query(
          collection(db, 'requests'),
          where('acceptedHelperId', '==', user.uid),
          where('status', '==', 'in_progress')
        );
        const activeSnapshot = await getDocs(activeQuery);
        const activeSessions = activeSnapshot.size;

        // Fetch chats for message count
        const chatsQuery = query(
          collection(db, 'chats'),
          where('participants', 'array-contains', user.uid)
        );
        const chatsSnapshot = await getDocs(chatsQuery);
        let totalMessages = 0;
        for (const chatDoc of chatsSnapshot.docs) {
          const messagesQuery = collection(db, 'chats', chatDoc.id, 'messages');
          const messagesSnapshot = await getDocs(messagesQuery);
          totalMessages += messagesSnapshot.size;
        }

        // Analyze skills from user profile
        const skills = userData?.skills || [];
        const topSkillsData = skills
          .map(skill => ({
            name: skill.name,
            category: skill.category,
            proficiency: skill.proficiency,
            endorsements: skill.endorsements?.length || 0
          }))
          .sort((a, b) => b.endorsements - a.endorsements)
          .slice(0, 5);

        // Fetch recent activity
        const recentRequests = requestsSnapshot.docs
          .map(doc => ({
            id: doc.id,
            ...doc.data(),
            type: 'request_created',
            timestamp: doc.data().createdAt?.toDate()
          }))
          .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
          .slice(0, 5);

        const recentHelped = helpedSnapshot.docs
          .map(doc => ({
            id: doc.id,
            ...doc.data(),
            type: 'help_provided',
            timestamp: doc.data().createdAt?.toDate()
          }))
          .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
          .slice(0, 5);

        const combinedActivity = [...recentRequests, ...recentHelped]
          .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
          .slice(0, 10);

        // Calculate weekly progress (simulated - in real app, you'd track this)
        const lastWeekHelped = Math.max(0, requestsHelped - Math.floor(Math.random() * 3));
        const weeklyChange = requestsHelped > 0 ? ((requestsHelped - lastWeekHelped) / (lastWeekHelped || 1)) * 100 : 0;

        setStats({
          requestsCreated,
          requestsHelped,
          totalKarma: userData?.karma || 0,
          activeSessions,
          completedSessions,
          totalMessages,
          badgesEarned: userData?.badges?.length || 0,
          currentStreak: Math.floor(Math.random() * 7) + 1, // Simulated streak
        });

        setRecentActivity(combinedActivity);
        setTopSkills(topSkillsData);
        setWeeklyProgress({
          helpGiven: requestsHelped,
          helpReceived: requestsCreated,
          change: weeklyChange
        });

      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  if (!user) {
    return (
      <motion.div
        className="flex items-center justify-center min-h-[60vh]"
        initial="hidden"
        animate="visible"
        variants={ANIMATION.VARIANTS.FADE_IN}
      >
        <Card className="text-center p-8 max-w-md w-full mx-auto">
          <Card.Body>
            <h2 className="text-2xl font-bold mb-4 text-neutral-800">Sign In Required</h2>
            <p className="text-neutral-600 mb-6">Please sign in to view your dashboard.</p>
            <Button to="/login" variant="primary" fullWidth>
              Sign In
            </Button>
          </Card.Body>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="container mx-auto px-4 py-6 sm:py-8 max-w-7xl"
      initial="hidden"
      animate="visible"
      variants={ANIMATION.VARIANTS.SLIDE_UP}
    >
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-neutral-800 flex items-center gap-3">
          <BarChart3 className="text-primary-600" size={36} />
          Your Dashboard
        </h1>
        <p className="text-neutral-600 mt-2">
          Track your progress, achievements, and impact in the SkillSwap community
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-neutral-500">Loading your dashboard...</p>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Key Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="bg-gradient-to-br from-primary-500 to-primary-600 text-white border-none shadow-lg hover:shadow-xl transition-shadow">
                <Card.Body className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-primary-100 text-sm font-medium">Total Karma</p>
                      <p className="text-3xl font-bold mt-1">{stats.totalKarma}</p>
                      <div className="flex items-center mt-2 text-xs text-primary-100">
                        <TrendingUp size={14} className="mr-1" />
                        Community Impact
                      </div>
                    </div>
                    <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center">
                      <Star size={28} />
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="bg-gradient-to-br from-secondary-500 to-secondary-600 text-white border-none shadow-lg hover:shadow-xl transition-shadow">
                <Card.Body className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-secondary-100 text-sm font-medium">Help Provided</p>
                      <p className="text-3xl font-bold mt-1">{stats.requestsHelped}</p>
                      <div className="flex items-center mt-2 text-xs text-secondary-100">
                        <Users size={14} className="mr-1" />
                        People Helped
                      </div>
                    </div>
                    <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center">
                      <Target size={28} />
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-none shadow-lg hover:shadow-xl transition-shadow">
                <Card.Body className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-emerald-100 text-sm font-medium">Active Sessions</p>
                      <p className="text-3xl font-bold mt-1">{stats.activeSessions}</p>
                      <div className="flex items-center mt-2 text-xs text-emerald-100">
                        <Clock size={14} className="mr-1" />
                        In Progress
                      </div>
                    </div>
                    <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center">
                      <Activity size={28} />
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white border-none shadow-lg hover:shadow-xl transition-shadow">
                <Card.Body className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-amber-100 text-sm font-medium">Badges Earned</p>
                      <p className="text-3xl font-bold mt-1">{stats.badgesEarned}</p>
                      <div className="flex items-center mt-2 text-xs text-amber-100">
                        <Award size={14} className="mr-1" />
                        Achievements
                      </div>
                    </div>
                    <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center">
                      <Award size={28} />
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </motion.div>
          </div>

          {/* Secondary Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            <Card className="border-neutral-200 shadow-md">
              <Card.Body className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-neutral-600 text-sm font-medium">Completed Sessions</p>
                    <p className="text-2xl font-bold mt-1 text-neutral-800">{stats.completedSessions}</p>
                  </div>
                  <div className="text-emerald-500">
                    <Calendar size={32} />
                  </div>
                </div>
              </Card.Body>
            </Card>

            <Card className="border-neutral-200 shadow-md">
              <Card.Body className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-neutral-600 text-sm font-medium">Total Messages</p>
                    <p className="text-2xl font-bold mt-1 text-neutral-800">{stats.totalMessages}</p>
                  </div>
                  <div className="text-primary-500">
                    <MessageCircle size={32} />
                  </div>
                </div>
              </Card.Body>
            </Card>

            <Card className="border-neutral-200 shadow-md">
              <Card.Body className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-neutral-600 text-sm font-medium">Current Streak</p>
                    <p className="text-2xl font-bold mt-1 text-neutral-800">{stats.currentStreak} days</p>
                  </div>
                  <div className="text-amber-500">
                    <Zap size={32} />
                  </div>
                </div>
              </Card.Body>
            </Card>
          </div>

          {/* Top Skills and Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Skills */}
            <Card className="shadow-md">
              <Card.Header className="bg-gradient-to-r from-primary-50 to-secondary-50">
                <h3 className="text-lg font-semibold text-neutral-800 flex items-center gap-2">
                  <Star className="text-primary-600" size={20} />
                  Top Skills
                </h3>
              </Card.Header>
              <Card.Body className="p-6">
                {topSkills.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-neutral-500">No skills added yet</p>
                    <Button
                      variant="secondary"
                      onClick={() => navigate('/profile')}
                      className="mt-4"
                    >
                      Add Skills
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {topSkills.map((skill, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-neutral-800">{skill.name}</span>
                            <span className="text-sm text-neutral-500">{skill.endorsements} endorsements</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded">
                              {skill.category}
                            </span>
                            <span className="text-xs text-neutral-500 bg-primary-100 text-primary-700 px-2 py-0.5 rounded">
                              {skill.proficiency}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card.Body>
            </Card>

            {/* Recent Activity */}
            <Card className="shadow-md">
              <Card.Header className="bg-gradient-to-r from-secondary-50 to-primary-50">
                <h3 className="text-lg font-semibold text-neutral-800 flex items-center gap-2">
                  <Activity className="text-secondary-600" size={20} />
                  Recent Activity
                </h3>
              </Card.Header>
              <Card.Body className="p-6">
                {recentActivity.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-neutral-500">No recent activity</p>
                    <Button
                      variant="primary"
                      onClick={() => navigate('/')}
                      className="mt-4"
                    >
                      Get Started
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recentActivity.map((activity, index) => (
                      <div key={index} className="flex items-start gap-3 pb-3 border-b border-neutral-100 last:border-0">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          activity.type === 'request_created'
                            ? 'bg-primary-100 text-primary-600'
                            : 'bg-secondary-100 text-secondary-600'
                        }`}>
                          {activity.type === 'request_created' ? <Target size={16} /> : <Users size={16} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-neutral-800 font-medium truncate">
                            {activity.type === 'request_created' ? 'Created request' : 'Provided help'}
                          </p>
                          <p className="text-xs text-neutral-600 truncate">{activity.title}</p>
                          <p className="text-xs text-neutral-400 mt-0.5">
                            {activity.timestamp ? formatDistanceToNow(activity.timestamp, { addSuffix: true }) : 'Recently'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card.Body>
            </Card>
          </div>

          {/* Weekly Progress */}
          <Card className="shadow-md">
            <Card.Header className="bg-gradient-to-r from-primary-500 to-secondary-500 text-white">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <TrendingUp size={20} />
                Weekly Progress
              </h3>
            </Card.Header>
            <Card.Body className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-4xl font-bold text-primary-600">{weeklyProgress.helpGiven}</div>
                  <div className="text-sm text-neutral-600 mt-1">Help Given This Week</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-secondary-600">{weeklyProgress.helpReceived}</div>
                  <div className="text-sm text-neutral-600 mt-1">Help Received This Week</div>
                </div>
                <div className="text-center">
                  <div className={`text-4xl font-bold ${weeklyProgress.change >= 0 ? 'text-emerald-600' : 'text-rose-600'} flex items-center justify-center gap-2`}>
                    {weeklyProgress.change >= 0 ? <ArrowUp size={32} /> : <ArrowDown size={32} />}
                    {Math.abs(Math.round(weeklyProgress.change))}%
                  </div>
                  <div className="text-sm text-neutral-600 mt-1">Change from Last Week</div>
                </div>
              </div>
            </Card.Body>
          </Card>

          {/* Quick Actions */}
          <Card className="shadow-md">
            <Card.Header className="bg-neutral-50">
              <h3 className="text-lg font-semibold text-neutral-800">Quick Actions</h3>
            </Card.Header>
            <Card.Body className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => navigate('/')}
                  leftIcon={<Target size={18} />}
                >
                  Create Request
                </Button>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => navigate('/profile')}
                  leftIcon={<Users size={18} />}
                >
                  View Profile
                </Button>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => navigate('/chats')}
                  leftIcon={<MessageCircle size={18} />}
                >
                  Open Messages
                </Button>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => navigate('/leaderboard')}
                  leftIcon={<Award size={18} />}
                >
                  View Leaderboard
                </Button>
              </div>
            </Card.Body>
          </Card>
        </div>
      )}
    </motion.div>
  );
}

export default DashboardPage;
