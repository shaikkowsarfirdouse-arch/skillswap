import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  useGetProfileQuery,
  useUpdateProfileMutation,
  useGetStatsQuery,
  useGetRecommendationsQuery,
} from "../services/usersApi";
import {
  Users,
  MessageSquare,
  Video,
  Calendar,
  X,
  Edit2,
  TrendingUp,
  Clock,
  Target,
  BarChart3,
  BookOpen,
  ChevronRight,
} from "lucide-react";
import { useSelector } from "react-redux";
import ProfileModal from "./ProfileModal";

const StatsCard = ({ icon: Icon, title, value, trend, change }) => (
  <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-5 sm:p-6 hover:shadow-md transition-shadow duration-200">
    <div className="flex items-start justify-between mb-3 sm:mb-4">
      <div className="w-9 h-9 sm:w-10 sm:h-10 bg-blue-100 dark:bg-blue-500/20 rounded-lg flex items-center justify-center">
        <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
      </div>
      {trend && (
        <div className="flex items-center text-emerald-600 dark:text-emerald-400 text-[10px] sm:text-xs font-semibold">
          <TrendingUp className="w-3 h-3 mr-1" />
          {trend}
        </div>
      )}
    </div>
    <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-1">{value}</p>
    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-1 sm:mb-3">{title}</p>
    {change && (
      <p className="text-[11px] sm:text-xs text-emerald-600 dark:text-emerald-400">
        {change} from last month
      </p>
    )}
  </div>
);

const SkillBadge = ({ skill, onRemove }) => (
  <span className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full text-xs sm:text-sm bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-slate-600 hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors">
    {skill}
    {onRemove && (
      <button onClick={() => onRemove(skill)} className="hover:text-red-500 transition-colors ml-1">
        <X className="w-3 h-3" />
      </button>
    )}
  </span>
);

const QuickActionCard = ({ icon: Icon, title, description, to, onClick }) => {
  const Component = to ? Link : "div";
  const props = to ? { to } : { onClick };
  return (
    <Component
      {...props}
      className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-md transition-all duration-200 group cursor-pointer"
    >
      <div className="w-9 h-9 sm:w-10 sm:h-10 bg-blue-100 dark:bg-blue-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-sm text-gray-900 dark:text-white truncate">{title}</h3>
        <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{description}</p>
      </div>
      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors flex-shrink-0 hidden sm:block" />
    </Component>
  );
};

const Dashboard = () => {
  const [greeting, setGreeting] = useState("");
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const userId = useSelector((state) => state.auth.user?._id);

  const { data: profile } = useGetProfileQuery(userId, { skip: !userId });
  const { data: stats } = useGetStatsQuery();
  const { data: recommendationsData, isLoading: recommendationsLoading } = useGetRecommendationsQuery(userId, { skip: !userId });
  const [updateProfile] = useUpdateProfileMutation();

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 18) setGreeting("Good afternoon");
    else setGreeting("Good evening");
  }, []);

  const handleProfileSave = async (updatedProfile) => {
    try {
      await updateProfile(updatedProfile).unwrap();
      setIsProfileModalOpen(false);
    } catch (error) {
      console.error("Error updating profile:", error);
    }
  };

  const statsCards = [
    { icon: Users, title: "Total Connections", value: stats?.totalConnections ?? 0, trend: "+12%", change: "+23" },
    { icon: MessageSquare, title: "Messages Sent", value: stats?.messagesSent ?? 0, trend: "+24%", change: "+156" },
    { icon: Video, title: "Video Calls", value: stats?.videoCalls ?? 0, trend: "+8%", change: "+12" },
    { icon: Calendar, title: "Scheduled Calls", value: stats?.scheduledCalls ?? 0, trend: "+5%", change: "+3" },
  ];

  const quickActions = [
    { icon: Users, title: "Find New Connections", description: "Discover people with complementary skills", to: "/home" },
    { icon: MessageSquare, title: "View My Matches", description: "Chat with your connected peers", to: "/matches" },
    { icon: BarChart3, title: "Skill Progress", description: "Track your learning journey" },
    { icon: Target, title: "Set Goals", description: "Define your learning objectives" },
  ];

  const recentActivities = [
    { icon: Video, title: "Video call with Alex Johnson", time: "45 minutes ago", duration: "32m 16s" },
    { icon: MessageSquare, title: "New message from Sarah Chen", time: "2 hours ago", duration: "5 messages" },
    { icon: Users, title: "Connected with Mike Rodriguez", time: "1 day ago", duration: "New connection" },
    { icon: BookOpen, title: "Completed JavaScript course", time: "2 days ago", duration: "8 hours" },
  ];

  return (
    <div className="min-h-screen w-full bg-gray-50 dark:bg-slate-900 overflow-x-hidden">
      {/* COVER SECTION */}
      <div className="relative w-full">
        <div className="h-28 sm:h-36 md:h-44 w-full relative overflow-hidden bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600">
          {profile?.user?.coverPhoto ? (
            <img
              src={profile.user.coverPhoto}
              className="w-full h-full object-cover"
              alt="Cover"
            />
          ) : (
            <div className="w-full h-full opacity-30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white to-transparent" />
          )}
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-6 pt-2">
            {/* Avatar */}
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-xl border-4 border-white dark:border-slate-900 flex-shrink-0 mx-auto sm:mx-0 -mt-12 sm:-mt-14 relative z-10 bg-white dark:bg-slate-800">
              {profile?.user?.avatar ? (
                <img
                  src={profile.user.avatar}
                  alt="User"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "/placeholder.svg";
                  }}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white text-3xl font-semibold">
                  {profile?.user?.username?.[0]?.toUpperCase() || "U"}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 text-center sm:text-left min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white truncate">
                {greeting}, {profile?.user?.username}! 👋
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">
                Ready to connect and learn today?
              </p>
            </div>

            {/* Buttons */}
            <div className="flex gap-2 justify-center sm:justify-end flex-wrap flex-shrink-0">
              <button
                onClick={() => setIsProfileModalOpen(true)}
                className="px-3.5 sm:px-4 py-2 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-xl border border-gray-300 dark:border-slate-600 hover:border-gray-400 dark:hover:border-slate-500 text-xs sm:text-sm font-medium transition-colors shadow-sm"
              >
                <Edit2 className="inline w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                Edit
              </button>

              <Link
                to="/home"
                className="px-3.5 sm:px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:opacity-90 text-xs sm:text-sm font-medium transition shadow-sm"
              >
                <Users className="inline w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                Connect
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statsCards.map((stat, i) => (
            <StatsCard key={i} {...stat} />
          ))}
        </div>

        {/* Profile Overview */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 p-5 sm:p-8 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-0">
              Profile Overview
            </h2>
            <button
              onClick={() => setIsProfileModalOpen(true)}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2 text-sm font-medium"
            >
              <Edit2 className="w-4 h-4" /> Edit
            </button>
          </div>

          <div className="grid gap-6 sm:gap-8 lg:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-2">
                Bio
              </h3>
              <p className="text-gray-700 dark:text-gray-300 text-sm sm:text-base leading-relaxed">
                {profile?.user?.bio || "No bio added yet."}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-2">
                Skills ({profile?.user?.skills?.length || 0})
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile?.user?.skills?.length ? (
                  profile.user.skills.map((s) => <SkillBadge key={s} skill={s} />)
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 text-sm">
                    No skills added
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 p-5 sm:p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">SkillMatch AI Recommendations</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Semantic matches based on offered and desired skills.</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 text-xs font-semibold">New</span>
          </div>

          {recommendationsLoading ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Loading recommendations...</p>
          ) : (recommendationsData?.recommendations?.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {recommendationsData.recommendations.map((item) => (
                <div key={item.user._id} className="border border-gray-200 dark:border-slate-700 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-900 dark:text-white">{item.user.username}</h3>
                    <span className="text-xs font-medium text-purple-600 dark:text-purple-400">{item.matchType}</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{item.reason}</p>
                  <div className="flex flex-wrap gap-2">
                    {(item.user.offeredSkills || item.user.skills || []).slice(0, 3).map((skill) => (
                      <span key={skill} className="px-2 py-1 rounded-full bg-gray-100 dark:bg-slate-700 text-xs text-gray-700 dark:text-gray-300">{skill}</span>
                    ))}
                  </div>
                  <div className="mt-4 text-sm text-blue-600 dark:text-blue-400 font-medium">Score: {item.score}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">Add offered and desired skills to see your first recommendations.</p>
          ))}
        </div>

        {/* Quick Actions & Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          {/* Quick Actions */}
          <div className="lg:col-span-2">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-4">
              Quick Actions
            </h2>
            <div className="grid gap-3">
              {quickActions.map((action, i) => (
                <QuickActionCard key={i} {...action} />
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 p-5 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                Recent Activity
              </h2>
              <Clock className="w-4 h-4 text-gray-400" />
            </div>

            <div className="space-y-3">
              {recentActivities.map((activity, i) => (
                <div
                  key={i}
                  className="pb-3 border-b border-gray-100 dark:border-slate-700 last:border-0 last:pb-0"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg bg-gray-100 dark:bg-slate-700 flex-shrink-0 mt-0.5">
                      <activity.icon className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {activity.title}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500">{activity.time}</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {activity.duration}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Profile Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profile={{
          username: profile?.user?.username || "",
          bio: profile?.user?.bio || "",
          skills: profile?.user?.skills || [],
          offeredSkills: profile?.user?.offeredSkills || [],
          desiredSkills: profile?.user?.desiredSkills || [],
          skillContext: profile?.user?.skillContext || "",
          learningGoals: profile?.user?.learningGoals || [],
          skillLevel: profile?.user?.skillLevel || "Intermediate",
          avatar: profile?.user?.avatar || "",
          coverPhoto: profile?.user?.coverPhoto || "",
          _id: profile?.user?._id,
        }}
      />
    </div>
  );
};

export default Dashboard;
