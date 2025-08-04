import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../store/store';
import { addProject } from '../store/slices/projectSlice';
import CreateProjectModal from '../components/UI/CreateProjectModal';

const ProjectsPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { projects } = useSelector((state: RootState) => state.project);
  const dispatch = useDispatch();

  const handleCreateProject = async (projectData: any) => {
    try {
      const response = await fetch('http://localhost:8080/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: projectData.title,
          description: projectData.description,
          startDate: new Date().toISOString(),
          endDate: null,
        }),
      });

      if (response.ok) {
        const newProject = await response.json();
        dispatch(addProject(newProject));
      } else {
        console.error('Failed to create project');
        // Fallback to local storage for now
        const newProject = {
          id: Date.now(),
          name: projectData.title,
          description: projectData.description,
          status: 'ACTIVE',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        dispatch(addProject(newProject));
      }
    } catch (error) {
      console.error('Error creating project:', error);
      // Fallback to local storage
      const newProject = {
        id: Date.now(),
        name: projectData.title,
        description: projectData.description,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      dispatch(addProject(newProject));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">프로젝트</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium flex items-center space-x-2 shadow-lg transition-all hover:shadow-xl"
        >
          <span className="text-xl">+</span>
          <span>새 프로젝트</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => (
          <div key={project.id} className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow border border-gray-100">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <div className="w-6 h-6 bg-white rounded opacity-80"></div>
              </div>
              <div className="w-6 h-6 text-yellow-500">⭐</div>
            </div>
            <h3 className="text-xl font-semibold mb-2 text-gray-900">{project.name}</h3>
            <p className="text-gray-600 mb-4 line-clamp-2">{project.description || '설명 없음'}</p>
            <div className="flex justify-between items-center">
              <span className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full font-medium">
                {project.status}
              </span>
              <button className="text-purple-600 hover:text-purple-800 text-sm font-medium hover:underline">
                열기
              </button>
            </div>
          </div>
        ))}
      </div>

      {projects.length === 0 && (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
            <div className="w-12 h-12 bg-gray-300 rounded-lg"></div>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">아직 프로젝트가 없습니다</h3>
          <p className="text-gray-500 mb-6">첫 번째 프로젝트를 만들어 팀과 협업을 시작해보세요!</p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            프로젝트 만들기
          </button>
        </div>
      )}

      <CreateProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateProject}
      />
    </div>
  );
};

export default ProjectsPage;