import { useState, useEffect } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, Target, Zap, TrendingUp, MessageCircle, UserPlus, Filter, X } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import Card from '../components/shared/Card';
import Button from '../components/shared/Button';
import { ANIMATION } from '../utils/DesignSystem';
import { findComplementaryMatches, calculateCategoryExpertise } from '../utils/skillMatching';

function SkillMatchesPage() {
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [currentUserData, setCurrentUserData] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [minScore, setMinScore] = useState(0);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch all users
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const usersData = usersSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setAllUsers(usersData);

        // Find current user data
        const userData = usersData.find(u => u.id === user.uid);
        setCurrentUserData(userData);

        if (userData) {
          // Calculate matches
          const matchResults = findComplementaryMatches(userData, usersData);
          setMatches(matchResults);
        }
      } catch (error) {
        console.error('Error fetching matches:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const filteredMatches = matches.filter(match => {
    if (match.overallScore < minScore) return false;

    if (selectedCategory === 'all') return true;

    return match.user.skills?.some(skill => skill.category === selectedCategory);
  });

  const categories = [...new Set(allUsers.flatMap(u => u.skills?.map(s => s.category) || []))];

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
            <p className="text-neutral-600 mb-6">Please sign in to find your skill matches.</p>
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
          <Users className="text-primary-600" size={36} />
          Skill Matches
        </h1>
        <p className="text-neutral-600 mt-2">
          Find people with complementary skills for mutual learning and skill swapping
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-neutral-500">Finding your perfect matches...</p>
          </div>
        </div>
      ) : !currentUserData?.skills || currentUserData.skills.length === 0 ? (
        <Card className="text-center p-12">
          <Card.Body>
            <div className="w-20 h-20 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <UserPlus size={40} className="text-primary-600" />
            </div>
            <h2 className="text-2xl font-bold text-neutral-800 mb-3">Add Your Skills First</h2>
            <p className="text-neutral-600 mb-6 max-w-md mx-auto">
              To find the best skill matches, you need to add your skills to your profile first.
              This helps us connect you with people who have complementary skills.
            </p>
            <Button
              variant="primary"
              onClick={() => navigate('/profile')}
              leftIcon={<UserPlus size={18} />}
            >
              Add Skills to Profile
            </Button>
          </Card.Body>
        </Card>
      ) : (
        <>
          {/* Filters */}
          <Card className="mb-6 shadow-md">
            <Card.Body className="p-4 sm:p-6">
              <div className="flex items-center gap-2 mb-4">
                <Filter className="text-neutral-600" size={20} />
                <h3 className="font-semibold text-neutral-800">Filters</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Category Filter */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Filter by Category
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setSelectedCategory('all')}
                      className={`px-3 py-1.5 text-sm rounded-full transition-colors ${
                        selectedCategory === 'all'
                          ? 'bg-primary-500 text-white'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      All
                    </button>
                    {categories.slice(0, 6).map(category => (
                      <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={`px-3 py-1.5 text-sm rounded-full transition-colors ${
                          selectedCategory === category
                            ? 'bg-primary-500 text-white'
                            : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                        }`}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                  {selectedCategory !== 'all' && (
                    <button
                      onClick={() => setSelectedCategory('all')}
                      className="mt-2 text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                    >
                      <X size={14} />
                      Clear filter
                    </button>
                  )}
                </div>

                {/* Match Score Filter */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Minimum Match Score: {minScore}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={minScore}
                    onChange={(e) => setMinScore(Number(e.target.value))}
                    className="w-full h-2 bg-neutral-200 rounded-lg appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${minScore}%, #e5e7eb ${minScore}%, #e5e7eb 100%)`
                    }}
                  />
                </div>
              </div>
            </Card.Body>
          </Card>

          {/* Match Results */}
          {filteredMatches.length === 0 ? (
            <Card className="text-center p-12">
              <Card.Body>
                <div className="w-20 h-20 bg-gradient-to-br from-neutral-100 to-neutral-200 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Users size={40} className="text-neutral-400" />
                </div>
                <h2 className="text-2xl font-bold text-neutral-800 mb-3">No Matches Found</h2>
                <p className="text-neutral-600 mb-6 max-w-md mx-auto">
                  Try adjusting your filters or add more skills to your profile to find better matches.
                </p>
                <div className="flex gap-3 justify-center">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSelectedCategory('all');
                      setMinScore(0);
                    }}
                  >
                    Reset Filters
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => navigate('/profile')}
                  >
                    Update Profile
                  </Button>
                </div>
              </Card.Body>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredMatches.map((match, index) => (
                <motion.div
                  key={match.user.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="h-full shadow-md hover:shadow-lg transition-shadow">
                    <Card.Body className="p-6">
                      {/* User Header */}
                      <div className="flex items-start gap-4 mb-4">
                        {match.user.photoURL ? (
                          <img
                            src={match.user.photoURL}
                            alt=""
                            className="w-16 h-16 rounded-full border-2 border-primary-200 shadow-md"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-300 to-secondary-300 flex items-center justify-center text-white font-bold text-2xl shadow-md">
                            {match.user.displayName?.charAt(0) || '?'}
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-bold text-neutral-800 truncate">
                            {match.user.displayName || 'Anonymous User'}
                          </h3>
                          {match.user.bio && (
                            <p className="text-sm text-neutral-600 line-clamp-2 mt-1">
                              {match.user.bio}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Match Scores */}
                      <div className="grid grid-cols-3 gap-3 mb-4">
                        <div className="text-center p-3 bg-gradient-to-br from-primary-50 to-primary-100 rounded-lg">
                          <div className="text-2xl font-bold text-primary-700">
                            {match.overallScore}%
                          </div>
                          <div className="text-xs text-primary-600 font-medium">Overall</div>
                        </div>
                        <div className="text-center p-3 bg-gradient-to-br from-secondary-50 to-secondary-100 rounded-lg">
                          <div className="text-2xl font-bold text-secondary-700">
                            {match.similarityScore}%
                          </div>
                          <div className="text-xs text-secondary-600 font-medium">Similar</div>
                        </div>
                        <div className="text-center p-3 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg">
                          <div className="text-2xl font-bold text-emerald-700">
                            {match.complementaryScore}%
                          </div>
                          <div className="text-xs text-emerald-600 font-medium">Complement</div>
                        </div>
                      </div>

                      {/* Skills */}
                      <div className="mb-4">
                        <h4 className="text-sm font-semibold text-neutral-700 mb-2 flex items-center gap-1">
                          <Target size={16} className="text-primary-600" />
                          Their Skills
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {match.user.skills?.slice(0, 6).map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 bg-neutral-100 text-neutral-700 text-xs rounded-full font-medium"
                            >
                              {skill.name}
                            </span>
                          ))}
                          {match.user.skills?.length > 6 && (
                            <span className="px-2.5 py-1 bg-neutral-100 text-neutral-500 text-xs rounded-full">
                              +{match.user.skills.length - 6} more
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="flex items-center justify-between text-sm text-neutral-600 mb-4 pb-4 border-b border-neutral-200">
                        <div className="flex items-center gap-1">
                          <Zap size={16} className="text-amber-500" />
                          <span>{match.user.karma || 0} Karma</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <TrendingUp size={16} className="text-emerald-500" />
                          <span>{match.user.helpOffered || 0} Helped</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2">
                        <Button
                          variant="primary"
                          fullWidth
                          onClick={() => navigate(`/profile?userId=${match.user.id}`)}
                          leftIcon={<Users size={16} />}
                        >
                          View Profile
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            // Would create a chat - placeholder for now
                            navigate('/chats');
                          }}
                          className="shrink-0"
                        >
                          <MessageCircle size={18} />
                        </Button>
                      </div>
                    </Card.Body>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}

          {/* Showing count */}
          {filteredMatches.length > 0 && (
            <div className="mt-6 text-center text-sm text-neutral-500">
              Showing {filteredMatches.length} of {matches.length} matches
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}

export default SkillMatchesPage;
