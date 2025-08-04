import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../store/store';
import { loginSuccess, loginFailure } from '../store/slices/authSlice';

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, token, isAuthenticated, isLoading, error } = useSelector(
    (state: RootState) => state.auth
  );

  useEffect(() => {
    const checkAuth = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken && !isAuthenticated) {
        try {
          // TODO: API 호출하여 토큰 검증
          // 임시로 토큰이 있으면 인증된 것으로 처리
          const mockUser = {
            id: 1,
            username: 'testuser',
            email: 'test@example.com',
            firstName: 'Test',
            lastName: 'User'
          };
          dispatch(loginSuccess({ user: mockUser, token: storedToken }));
        } catch (error) {
          dispatch(loginFailure('Token validation failed'));
          localStorage.removeItem('token');
        }
      }
    };

    checkAuth();
  }, [dispatch, isAuthenticated]);

  return {
    user,
    token,
    isAuthenticated,
    isLoading,
    error,
  };
};