import React, { useState } from 'react';
import { ArrowLeft, X, Globe, Lock, Users } from 'lucide-react';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (projectData: any) => void;
}

const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedType, setSelectedType] = useState('피드');
  const [isCompanyPublic, setIsCompanyPublic] = useState(true);
  const [requiresApproval, setRequiresApproval] = useState(true);
  const [permission, setPermission] = useState('선택');

  const projectTypes = ['피드', '업무', '간트차트', '캘린더', '파일'];

  const handleSubmit = () => {
    if (!title.trim()) return;
    
    const projectData = {
      title,
      description,
      type: selectedType,
      isCompanyPublic,
      requiresApproval,
      permission,
    };
    
    onSubmit(projectData);
    
    // Reset form
    setTitle('');
    setDescription('');
    setSelectedType('피드');
    setIsCompanyPublic(true);
    setRequiresApproval(true);
    setPermission('선택');
    
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      {/* Background decorative elements */}
      <div className="absolute top-10 right-10 w-32 h-32 bg-yellow-400 rounded-full opacity-80"></div>
      <div className="absolute bottom-20 left-20 w-24 h-24 bg-orange-500 rounded-full opacity-80"></div>
      <div className="absolute top-1/2 right-10">
        <div className="w-0 h-0 border-l-[100px] border-l-transparent border-r-[100px] border-r-transparent border-b-[150px] border-b-purple-500 opacity-60"></div>
      </div>
      <div className="absolute bottom-0 right-1/3">
        <div className="w-0 h-0 border-l-[80px] border-l-transparent border-r-[80px] border-r-transparent border-b-[120px] border-b-purple-600 opacity-40"></div>
      </div>
      
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2">
          {/* Left side - Form */}
          <div className="p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-4">
                <button 
                  onClick={onClose}
                  className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors"
                >
                  <ArrowLeft size={20} className="text-gray-600" />
                </button>
                <h2 className="text-2xl font-bold text-gray-900">프로젝트 만들기</h2>
              </div>
              <button 
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Title Input */}
            <div className="mb-8">
              <input
                type="text"
                placeholder="제목을 입력하세요"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-base"
              />
            </div>

            {/* 설명입력 Section */}
            <div className="mb-8">
              <h3 className="text-base font-medium text-gray-700 mb-4">설명입력</h3>
              <textarea
                placeholder="프로젝트 설명을 입력하세요"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none text-base"
              />
            </div>

            {/* 홈팀 설정 Section */}
            <div className="mb-8">
              <div className="flex items-center space-x-2 mb-4">
                <Globe size={20} className="text-gray-600" />
                <h3 className="text-base font-medium text-gray-700">홈팀 설정</h3>
              </div>
              
              <div className="flex flex-wrap gap-3">
                {projectTypes.map((type) => (
                  <button
                    key={type}
                    onClick={() => setSelectedType(type)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      selectedType === type
                        ? 'bg-purple-100 border border-purple-300 text-purple-700'
                        : 'bg-gray-50 border border-gray-200 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Settings */}
            <div className="space-y-6 mb-8">
              {/* 회사 공개 설정 */}
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center space-x-3">
                  <Globe size={20} className="text-gray-600" />
                  <span className="text-gray-900 text-base">회사 공개 설정</span>
                </div>
                <button
                  onClick={() => setIsCompanyPublic(!isCompanyPublic)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    isCompanyPublic ? 'bg-purple-600' : 'bg-gray-300'
                  } relative`}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform ${
                      isCompanyPublic ? 'translate-x-6' : 'translate-x-0.5'
                    } absolute top-0.5`}
                  />
                </button>
              </div>

              {/* 관리자 승인 후 참여 가능 */}
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center space-x-3">
                  <Lock size={20} className="text-gray-600" />
                  <span className="text-gray-900 text-base">관리자 승인 후 참여 가능</span>
                </div>
                <button
                  onClick={() => setRequiresApproval(!requiresApproval)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    requiresApproval ? 'bg-purple-600' : 'bg-gray-300'
                  } relative`}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform ${
                      requiresApproval ? 'translate-x-6' : 'translate-x-0.5'
                    } absolute top-0.5`}
                  />
                </button>
              </div>

              {/* 권한 설정 */}
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center space-x-3">
                  <Users size={20} className="text-gray-600" />
                  <span className="text-gray-900 text-base">권한 설정</span>
                </div>
                <select
                  value={permission}
                  onChange={(e) => setPermission(e.target.value)}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white min-w-[80px]"
                >
                  <option value="선택">선택</option>
                  <option value="관리자">관리자</option>
                  <option value="편집자">편집자</option>
                  <option value="뷰어">뷰어</option>
                </select>
              </div>
            </div>

            {/* Create Button */}
            <button
              onClick={handleSubmit}
              disabled={!title.trim()}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-4 rounded-xl transition-all duration-200 text-base shadow-lg"
            >
              프로젝트 생성
            </button>
          </div>

          {/* Right side - Preview */}
          <div className="bg-gradient-to-br from-blue-50 to-purple-50 p-8 flex items-center justify-center relative">
            <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-sm relative">
              {/* Project Preview Card */}
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                  <div className="w-6 h-6 bg-white rounded opacity-80"></div>
                </div>
                <div className="w-6 h-6 text-yellow-500">⭐</div>
              </div>
              
              {/* Content Area */}
              <div className="space-y-3 mb-4">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
              
              {/* Large Content Box */}
              <div className="h-24 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center">
                <div className="text-gray-400 text-sm">프로젝트 미리보기</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateProjectModal;