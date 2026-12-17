/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HelpGuideView } from './components/HelpGuideView';
import { HomeView } from './components/HomeView';
import { MyComplaintsView } from './components/MyComplaintsView';
import { Navbar } from './components/Navbar';
import { SubmitComplaintView } from './components/SubmitComplaintView';
import { AuthProvider } from './context/AuthContext';
import type { AppView, ComplaintCategory } from './types/lntCare';

function LntCareShell() {
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [selectedCategory, setSelectedCategory] = useState<ComplaintCategory>('infrastructure');

  const handleNavigate = (view: AppView) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (category: ComplaintCategory) => {
    setSelectedCategory(category);
    setCurrentView('submit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1C1917]">
      <Navbar currentView={currentView} onNavigate={handleNavigate} />

      <main className="flex-1">
        {currentView === 'home' && (
          <HomeView
            onNavigate={handleNavigate}
            onSelectCategory={handleSelectCategory}
          />
        )}
        {currentView === 'submit' && (
          <SubmitComplaintView
            initialCategory={selectedCategory}
            onNavigate={handleNavigate}
          />
        )}
        {currentView === 'my-cases' && (
          <MyComplaintsView onNavigate={handleNavigate} />
        )}
        {currentView === 'help' && (
          <HelpGuideView onNavigate={handleNavigate} />
        )}
        {currentView === 'admin' && (
          <AdminDashboardView onNavigate={handleNavigate} />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <LntCareShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
