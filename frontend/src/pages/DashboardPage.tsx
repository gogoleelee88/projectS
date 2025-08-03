import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { motion } from 'framer-motion';
import { 
  CalendarDays, 
  Users, 
  CheckCircle, 
  Clock, 
  Plus,
  BarChart3,
  MessageSquare,
  Video,
  FileText,
  Star
} from 'lucide-react';

import { dashboardAPI } from '../api/dashboard';
import { useAuth } from '../hooks/useAuth';

// Components
import DashboardCard from '../components/Dashboard/DashboardCard';
import ProjectOverview from '../components/Dashboard/ProjectOverview';
import RecentActivity from '../components/Dashboard/RecentActivity';
import UpcomingMeetings from '../components/Dashboard/UpcomingMeetings';
import TasksSummary from '../components/Dashboard/TasksSummary';
import QuickActions from '../components/Dashboard/QuickActions';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import ErrorMessage from '../components/UI/ErrorMessage';

interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  completedTasks: number;
  upcomingMeetings: number;
  teamMembers: number;
}

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [timeFilter, setTimeFilter] = useState<'week' | 'month'>('week');

  // Dashboard data queries
  const { 
    data: stats, 
    isLoading: statsLoading, 
    error: statsError 
  } = useQuery<DashboardStats>(
    ['dashboard-stats', timeFilter], 
    () => dashboardAPI.getStats(timeFilter),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  const { 
    data: projects, 
    isLoading: projectsLoading 
  } = useQuery(
    ['dashboard-projects'], 
    dashboardAPI.getRecentProjects,
    {
      staleTime: 10 * 60 * 1000, // 10 minutes
    }
  );

  const { 
    data: activities, 
    isLoading: activitiesLoading 
  } = useQuery(
    ['dashboard-activities'], 
    dashboardAPI.getRecentActivities
  );

  const { 
    data: meetings, 
    isLoading: meetingsLoading 
  } = useQuery(
    ['dashboard-meetings'], 
    dashboardAPI.getUpcomingMeetings
  );

  const { 
    data: tasks, 
    isLoading: tasksLoading 
  } = useQuery(
    ['dashboard-tasks'], 
    dashboardAPI.getTasksSummary
  );

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return '좋은 아침입니다';
    if (hour < 18) return '좋은 오후입니다';
    return '좋은 저녁입니다';
  };

  const completionRate = stats ? 
    Math.round((stats.completedTasks / stats.totalTasks) * 100) || 0 : 0;

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (statsError) {
    return <ErrorMessage message="대시보드 데이터를 불러오는데 실패했습니다." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div 
        className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6 text-white"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold mb-2">
              {getGreeting()}, {user?.fullName}님! 👋
            </h1>
            <p className="text-blue-100">
              오늘도 멋진 하루를 시작해보세요. 현재 {stats?.activeProjects}개의 활성 프로젝트가 진행 중입니다.
            </p>
          </div>
          
          <div className="flex space-x-2">
            <button
              onClick={() => setTimeFilter('week')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                timeFilter === 'week' 
                  ? 'bg-white text-blue-600' 
                  : 'bg-blue-500 text-white hover:bg-blue-400'
              }`}
            >
              이번 주
            </button>
            <button
              onClick={() => setTimeFilter('month')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                timeFilter === 'month' 
                  ? 'bg-white text-blue-600' 
                  : 'bg-blue-500 text-white hover:bg-blue-400'
              }`}
            >
              이번 달
            </button>
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div 
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <DashboardCard
          title="전체 프로젝트"
          value={stats?.totalProjects || 0}
          icon={<FileText className="w-6 h-6" />}
          color="bg-blue-500"
          change="+2"
          changeType="increase"
        />
        
        <DashboardCard
          title="완료된 업무"
          value={`${completionRate}%`}
          icon={<CheckCircle className="w-6 h-6" />}
          color="bg-green-500"
          change="+5%"
          changeType="increase"
        />
        
        <DashboardCard
          title="팀 멤버"
          value={stats?.teamMembers || 0}
          icon={<Users className="w-6 h-6" />}
          color="bg-purple-500"
          change="+1"
          changeType="increase"
        />
        
        <DashboardCard
          title="예정된 회의"
          value={stats?.upcomingMeetings || 0}
          icon={<Video className="w-6 h-6" />}
          color="bg-orange-500"
          change="오늘 3개"
          changeType="neutral"
        />
      </motion.div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Project Overview */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <ProjectOverview 
              projects={projects} 
              isLoading={projectsLoading}
            />
          </motion.div>

          {/* Tasks Summary */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <TasksSummary 
              tasks={tasks} 
              isLoading={tasksLoading}
            />
          </motion.div>

          {/* Recent Activity */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <RecentActivity 
              activities={activities} 
              isLoading={activitiesLoading}
            />
          </motion.div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <QuickActions />
          </motion.div>

          {/* Upcoming Meetings */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <UpcomingMeetings 
              meetings={meetings} 
              isLoading={meetingsLoading}
            />
          </motion.div>

          {/* AI Recommendations */}
          <motion.div
            className="bg-white rounded-lg shadow p-6"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <div className="flex items-center mb-4">
              <Star className="w-5 h-5 text-yellow-500 mr-2" />
              <h3 className="text-lg font-semibold">AI 추천</h3>
            </div>
            
            <div className="space-y-3">
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  💡 "UI 개선" 태스크의 마감일이 내일입니다. 우선 처리하시기 바랍니다.
                </p>
              </div>
              
              <div className="p-3 bg-green-50 rounded-lg">
                <p className="text-sm text-green-800">
                  🎯 팀 회의가 예정되어 있습니다. 안건을 미리 준비해보세요.
                </p>
              </div>
              
              <div className="p-3 bg-purple-50 rounded-lg">
                <p className="text-sm text-purple-800">
                  📊 이번 주 생산성이 20% 향상되었습니다. 잘하고 계세요!
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;