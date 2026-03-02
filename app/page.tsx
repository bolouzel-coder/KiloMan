'use client';

import GameContainer from './components/Game/GameContainer';
import AuthScreen from './components/Auth/AuthScreen';
import { useAuth } from './lib/auth-context';

export default function Home() {
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <main className="w-screen h-screen overflow-hidden bg-black flex items-center justify-center">
        <p className="text-white text-lg animate-pulse">Loading...</p>
      </main>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <main className="w-screen h-screen overflow-hidden bg-black relative">
      {/* User bar */}
      <div className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-2 bg-black/60 backdrop-blur-sm">
        <span className="text-white text-sm">
          Playing as <strong>{user.username}</strong>
        </span>
        <button
          onClick={logout}
          className="text-xs text-gray-400 hover:text-white border border-gray-600 hover:border-gray-400 px-3 py-1 rounded transition-colors"
        >
          Sign Out
        </button>
      </div>
      <GameContainer />
    </main>
  );
}
