/**
 * Skill Matching Algorithm for SkillSwap
 * Helps users find others with complementary skills for mutual learning
 */

/**
 * Calculate similarity score between two users based on their skills
 * @param {Object} user1 - First user object with skills array
 * @param {Object} user2 - Second user object with skills array
 * @returns {number} - Similarity score (0-100)
 */
export const calculateSkillSimilarity = (user1, user2) => {
  if (!user1?.skills || !user2?.skills || user1.skills.length === 0 || user2.skills.length === 0) {
    return 0;
  }

  const skills1 = user1.skills.map(s => s.name.toLowerCase());
  const skills2 = user2.skills.map(s => s.name.toLowerCase());

  // Find common skills
  const commonSkills = skills1.filter(skill => skills2.includes(skill));
  const totalUniqueSkills = new Set([...skills1, ...skills2]).size;

  // Jaccard similarity coefficient
  const similarity = (commonSkills.length / totalUniqueSkills) * 100;

  return Math.round(similarity);
};

/**
 * Calculate complementary score between two users
 * Higher score means users have different skills that complement each other
 * @param {Object} user1 - First user object with skills array
 * @param {Object} user2 - Second user object with skills array
 * @returns {number} - Complementary score (0-100)
 */
export const calculateComplementaryScore = (user1, user2) => {
  if (!user1?.skills || !user2?.skills || user1.skills.length === 0 || user2.skills.length === 0) {
    return 0;
  }

  const skills1 = user1.skills.map(s => ({ name: s.name.toLowerCase(), category: s.category }));
  const skills2 = user2.skills.map(s => ({ name: s.name.toLowerCase(), category: s.category }));

  const categories1 = [...new Set(skills1.map(s => s.category))];
  const categories2 = [...new Set(skills2.map(s => s.category))];

  // Find different categories
  const differentCategories = categories1.filter(cat => !categories2.includes(cat)).length +
                              categories2.filter(cat => !categories1.includes(cat)).length;

  const totalCategories = new Set([...categories1, ...categories2]).size;

  // Complementary score based on category diversity
  const complementaryScore = (differentCategories / (totalCategories || 1)) * 100;

  return Math.round(complementaryScore);
};

/**
 * Find users who can help with specific skills
 * @param {Array} allUsers - Array of all user objects
 * @param {string} currentUserId - Current user ID to exclude from results
 * @param {Array} desiredSkills - Array of skill names to search for
 * @returns {Array} - Sorted array of matching users with match scores
 */
export const findSkillHelpers = (allUsers, currentUserId, desiredSkills) => {
  if (!allUsers || !desiredSkills || desiredSkills.length === 0) {
    return [];
  }

  const normalizedDesiredSkills = desiredSkills.map(s => s.toLowerCase());

  const matches = allUsers
    .filter(user => user.id !== currentUserId)
    .map(user => {
      if (!user.skills || user.skills.length === 0) {
        return { user, matchScore: 0, matchedSkills: [] };
      }

      const matchedSkills = user.skills.filter(skill =>
        normalizedDesiredSkills.includes(skill.name.toLowerCase())
      );

      // Calculate match score based on:
      // 1. Number of matched skills (40%)
      // 2. Proficiency levels (40%)
      // 3. Endorsements (20%)
      const matchCount = matchedSkills.length;
      const proficiencyScore = matchedSkills.reduce((sum, skill) => {
        const proficiencyValues = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };
        return sum + (proficiencyValues[skill.proficiency?.toLowerCase()] || 1);
      }, 0);
      const endorsementScore = matchedSkills.reduce((sum, skill) =>
        sum + (skill.endorsements?.length || 0), 0
      );

      const matchScore =
        (matchCount / desiredSkills.length) * 40 +
        (proficiencyScore / (matchCount * 4 || 1)) * 40 +
        Math.min(endorsementScore / 10, 1) * 20;

      return {
        user,
        matchScore: Math.round(matchScore),
        matchedSkills: matchedSkills.map(s => s.name)
      };
    })
    .filter(match => match.matchScore > 0)
    .sort((a, b) => b.matchScore - a.matchScore);

  return matches;
};

/**
 * Find users with complementary skills for skill swapping
 * @param {Object} currentUser - Current user object with skills array
 * @param {Array} allUsers - Array of all user objects
 * @returns {Array} - Sorted array of users with complementary match scores
 */
export const findComplementaryMatches = (currentUser, allUsers) => {
  if (!currentUser?.skills || !allUsers || allUsers.length === 0) {
    return [];
  }

  const matches = allUsers
    .filter(user => user.id !== currentUser.id)
    .map(user => {
      const similarityScore = calculateSkillSimilarity(currentUser, user);
      const complementaryScore = calculateComplementaryScore(currentUser, user);

      // Balance between similarity (shared interests) and complementarity (different skills to exchange)
      // 30% similarity (for common ground) + 70% complementarity (for skill exchange potential)
      const overallScore = similarityScore * 0.3 + complementaryScore * 0.7;

      return {
        user,
        overallScore: Math.round(overallScore),
        similarityScore: Math.round(similarityScore),
        complementaryScore: Math.round(complementaryScore)
      };
    })
    .filter(match => match.overallScore > 20) // Only show meaningful matches
    .sort((a, b) => b.overallScore - a.overallScore);

  return matches;
};

/**
 * Get recommended users for a specific request
 * @param {Object} request - Request object with tags
 * @param {Array} allUsers - Array of all user objects
 * @param {string} requestOwnerId - ID of request owner to exclude
 * @returns {Array} - Sorted array of recommended users
 */
export const getRecommendedHelpersForRequest = (request, allUsers, requestOwnerId) => {
  if (!request?.tags || !allUsers || allUsers.length === 0) {
    return [];
  }

  return findSkillHelpers(allUsers, requestOwnerId, request.tags);
};

/**
 * Calculate user expertise score in a specific category
 * @param {Object} user - User object with skills array
 * @param {string} category - Skill category to evaluate
 * @returns {number} - Expertise score (0-100)
 */
export const calculateCategoryExpertise = (user, category) => {
  if (!user?.skills || user.skills.length === 0) {
    return 0;
  }

  const categorySkills = user.skills.filter(skill =>
    skill.category?.toLowerCase() === category.toLowerCase()
  );

  if (categorySkills.length === 0) {
    return 0;
  }

  const proficiencyValues = { beginner: 25, intermediate: 50, advanced: 75, expert: 100 };

  const avgProficiency = categorySkills.reduce((sum, skill) =>
    sum + (proficiencyValues[skill.proficiency?.toLowerCase()] || 25), 0
  ) / categorySkills.length;

  const totalEndorsements = categorySkills.reduce((sum, skill) =>
    sum + (skill.endorsements?.length || 0), 0
  );

  // Expertise = 70% proficiency + 30% endorsements (capped at 100)
  const expertiseScore = avgProficiency * 0.7 + Math.min(totalEndorsements * 3, 30);

  return Math.round(expertiseScore);
};

/**
 * Get skill suggestions based on user's existing skills
 * @param {Object} user - User object with skills array
 * @param {Array} skillDatabase - Database of all possible skills with metadata
 * @returns {Array} - Array of suggested skills to learn
 */
export const getSuggestedSkills = (user, skillDatabase = []) => {
  if (!user?.skills || user.skills.length === 0) {
    // Return popular skills if user has no skills
    return skillDatabase
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 10);
  }

  const userCategories = [...new Set(user.skills.map(s => s.category))];
  const userSkillNames = user.skills.map(s => s.name.toLowerCase());

  // Find skills in same categories that user doesn't have
  const suggestions = skillDatabase
    .filter(skill =>
      userCategories.includes(skill.category) &&
      !userSkillNames.includes(skill.name.toLowerCase())
    )
    .map(skill => ({
      ...skill,
      relevanceScore: calculateSkillRelevance(skill, user.skills)
    }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, 10);

  return suggestions;
};

/**
 * Calculate how relevant a skill is to a user's existing skills
 * @param {Object} skill - Skill object
 * @param {Array} userSkills - Array of user's current skills
 * @returns {number} - Relevance score
 */
const calculateSkillRelevance = (skill, userSkills) => {
  const categoryMatch = userSkills.some(s => s.category === skill.category) ? 50 : 0;
  const popularityScore = (skill.popularity || 0) * 0.5;
  return categoryMatch + popularityScore;
};

/**
 * Find learning paths - sequences of skills to learn based on user's goals
 * @param {Object} user - User object
 * @param {string} targetSkill - Target skill to learn
 * @param {Array} skillDatabase - Database of skills with prerequisites
 * @returns {Array} - Ordered array of skills to learn
 */
export const findLearningPath = (user, targetSkill, skillDatabase = []) => {
  const userSkillNames = user?.skills?.map(s => s.name.toLowerCase()) || [];
  const target = skillDatabase.find(s => s.name.toLowerCase() === targetSkill.toLowerCase());

  if (!target) {
    return [targetSkill];
  }

  const path = [];
  const visited = new Set();

  const buildPath = (skill) => {
    if (visited.has(skill.name) || userSkillNames.includes(skill.name.toLowerCase())) {
      return;
    }

    visited.add(skill.name);

    // Add prerequisites first
    if (skill.prerequisites && skill.prerequisites.length > 0) {
      skill.prerequisites.forEach(prereqName => {
        const prereq = skillDatabase.find(s => s.name.toLowerCase() === prereqName.toLowerCase());
        if (prereq) {
          buildPath(prereq);
        }
      });
    }

    path.push(skill.name);
  };

  buildPath(target);

  return path;
};
