import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { LoadingState } from './components/ui';
import { ToastViewport } from './components/ui/toast';
import { AdminConsolePage } from './features/admin/AdminModule';
import {
  AiConversationPage,
  AiHomePage,
  AiSavedConversationsPage,
  AiUsagePage,
} from './features/ai/AiAssistantModule';
import {
  ApplicationDetailsPage,
  ApplicationsAnalyticsPage,
  ApplicationsBoardPage,
  ApplicationsCalendarPage,
  ApplicationsListPage,
  ApplicationsOverviewPage,
} from './features/applications/ApplicationsModule';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
  WelcomePage,
} from './features/auth/AuthPages';
import { OnboardingPage } from './features/auth/OnboardingPage';
import {
  CareerCertificationsPage,
  CareerEducationPage,
  CareerExperiencePage,
  CareerGoalsPage,
  CareerOverviewPage,
  CareerPreferencesPage,
  CareerProfilePage,
  CareerProjectsPage,
  CareerSkillsPage,
} from './features/career/CareerModule';
import {
  CompaniesOverviewPage,
  CompanyDepartmentsPage,
  CompanyDirectoryPage,
  CompanyJobsPage,
  CompanyPeoplePage,
  CompanyProfilePage,
  DepartmentDetailsPage,
  DepartmentPeoplePage,
  PersonProfilePage,
  SavedCompaniesPage,
} from './features/companies/CompaniesModule';
import { OverviewPage } from './features/dashboard/OverviewPage';
import {
  DevelopmentOverviewPage,
  LearningResourcesPage,
  LearningRoadmapPage,
  MilestonesPage,
  SkillGapAnalysisPage,
  SkillsAssessmentPage,
} from './features/development/DevelopmentModule';
import {
  InboxComposePage,
  InboxDraftsPage,
  InboxMessagesPage,
  InboxOverviewPage,
  InboxThreadPage,
} from './features/inbox/InboxModule';
import {
  InterviewCalendarPage,
  InterviewDetailsPage,
  InterviewOverviewPage,
  InterviewPracticePage,
  InterviewPrepPage,
  OfferComparisonPage,
  OffersPage,
} from './features/interviews/InterviewsModule';
import { LegalDocumentPage } from './features/landing/LandingPage';
import {
  NetworkGraphPage,
  NetworkOverviewPage,
  NetworkPeopleDirectoryPage,
  NetworkRequestsPage,
  NetworkSuggestedPage,
} from './features/network/NetworkModule';
import {
  ApplicationPreparationPage,
  JobComparisonPage,
  JobDetailsPage,
  JobDiscoveryPage,
  OpportunitiesOverviewPage,
  RecommendedJobsPage,
  SavedJobsPage,
} from './features/opportunities/OpportunitiesModule';
import {
  ContactCategoriesPage,
  ContactProfilePage,
  ContactsListPage,
  FollowUpsPage,
  InteractionsPage,
  RelationshipNotesPage,
  RelationshipOverviewPage,
} from './features/relationships/RelationshipsModule';
import {
  HelpPage,
  NotificationsPage,
  SettingsAccountPage,
  SettingsAiPage,
  SettingsAppearancePage,
  SettingsConnectionsPage,
  SettingsNotificationsPage,
  SettingsPersonalPage,
  SettingsPrivacyPage,
  SettingsSecurityPage,
  SettingsSubscriptionPage,
} from './features/settings/SettingsModule';
import { useSession } from './lib/auth';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { data: session, isLoading } = useSession();
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center">
        <LoadingState label="Restoring OPACT workspace..." />
      </div>
    );
  }
  if (!session?.user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { data: session, isLoading } = useSession();
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center">
        <LoadingState label="Checking admin privileges..." />
      </div>
    );
  }
  if (!session?.user) return <Navigate to="/login" replace />;
  if (session.user.role !== 'admin') return <Navigate to="/app" replace />;
  return <>{children}</>;
}

function RedirectIfAuth({ children }: { children: React.ReactNode }) {
  const { data: session, isLoading } = useSession();
  if (isLoading) return null;
  if (session?.user) {
    return (
      <Navigate
        to={session.profile?.onboardingCompleted ? '/app' : '/onboarding'}
        replace
      />
    );
  }
  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <RedirectIfAuth>
                <WelcomePage />
              </RedirectIfAuth>
            }
          />
          <Route
            path="/register"
            element={
              <RedirectIfAuth>
                <RegisterPage />
              </RedirectIfAuth>
            }
          />
          <Route
            path="/login"
            element={
              <RedirectIfAuth>
                <LoginPage />
              </RedirectIfAuth>
            }
          />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/terms" element={<LegalDocumentPage slug="terms" />} />
          <Route
            path="/privacy"
            element={<LegalDocumentPage slug="privacy" />}
          />
          <Route
            path="/onboarding"
            element={
              <RequireAuth>
                <OnboardingPage />
              </RequireAuth>
            }
          />

          <Route
            path="/app"
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<OverviewPage />} />

            {/* AI Assistant */}
            <Route path="ai" element={<AiHomePage />} />
            <Route
              path="ai/chat/:conversationId"
              element={<AiConversationPage />}
            />
            <Route path="ai/saved" element={<AiSavedConversationsPage />} />
            <Route path="ai/usage" element={<AiUsagePage />} />

            {/* My Career */}
            <Route path="career" element={<CareerOverviewPage />} />
            <Route path="career/profile" element={<CareerProfilePage />} />
            <Route
              path="career/experience"
              element={<CareerExperiencePage />}
            />
            <Route path="career/education" element={<CareerEducationPage />} />
            <Route path="career/skills" element={<CareerSkillsPage />} />
            <Route
              path="career/certifications"
              element={<CareerCertificationsPage />}
            />
            <Route path="career/projects" element={<CareerProjectsPage />} />
            <Route
              path="career/preferences"
              element={<CareerPreferencesPage />}
            />
            <Route path="career/goals" element={<CareerGoalsPage />} />

            {/* Opportunities */}
            <Route
              path="opportunities"
              element={<OpportunitiesOverviewPage />}
            />
            <Route
              path="opportunities/discover"
              element={<JobDiscoveryPage />}
            />
            <Route path="opportunities/saved" element={<SavedJobsPage />} />
            <Route
              path="opportunities/recommended"
              element={<RecommendedJobsPage />}
            />
            <Route
              path="opportunities/compare"
              element={<JobComparisonPage />}
            />
            <Route
              path="opportunities/prepare/:jobId"
              element={<ApplicationPreparationPage />}
            />
            <Route path="opportunities/:jobId" element={<JobDetailsPage />} />

            {/* Companies & People */}
            <Route path="companies" element={<CompaniesOverviewPage />} />
            <Route
              path="companies/directory"
              element={<CompanyDirectoryPage />}
            />
            <Route path="companies/saved" element={<SavedCompaniesPage />} />
            <Route
              path="companies/:companyId"
              element={<CompanyProfilePage />}
            />
            <Route
              path="companies/:companyId/people"
              element={<CompanyPeoplePage />}
            />
            <Route
              path="companies/:companyId/departments"
              element={<CompanyDepartmentsPage />}
            />
            <Route
              path="companies/:companyId/departments/:departmentId"
              element={<DepartmentDetailsPage />}
            />
            <Route
              path="companies/:companyId/departments/:departmentId/people"
              element={<DepartmentPeoplePage />}
            />
            <Route
              path="companies/:companyId/jobs"
              element={<CompanyJobsPage />}
            />
            <Route path="people/:personId" element={<PersonProfilePage />} />

            {/* Network */}
            <Route path="network" element={<NetworkOverviewPage />} />
            <Route
              path="network/people"
              element={<NetworkPeopleDirectoryPage />}
            />
            <Route path="network/requests" element={<NetworkRequestsPage />} />
            <Route
              path="network/suggested"
              element={<NetworkSuggestedPage />}
            />
            <Route path="network/graph" element={<NetworkGraphPage />} />

            {/* Relationships */}
            <Route
              path="relationships"
              element={<RelationshipOverviewPage />}
            />
            <Route
              path="relationships/contacts"
              element={<ContactsListPage />}
            />
            <Route
              path="relationships/contacts/:contactId"
              element={<ContactProfilePage />}
            />
            <Route
              path="relationships/interactions"
              element={<InteractionsPage />}
            />
            <Route
              path="relationships/follow-ups"
              element={<FollowUpsPage />}
            />
            <Route
              path="relationships/categories"
              element={<ContactCategoriesPage />}
            />
            <Route
              path="relationships/notes"
              element={<RelationshipNotesPage />}
            />

            {/* Applications */}
            <Route path="applications" element={<ApplicationsOverviewPage />} />
            <Route
              path="applications/list"
              element={<ApplicationsListPage />}
            />
            <Route
              path="applications/board"
              element={<ApplicationsBoardPage />}
            />
            <Route
              path="applications/calendar"
              element={<ApplicationsCalendarPage />}
            />
            <Route
              path="applications/analytics"
              element={<ApplicationsAnalyticsPage />}
            />
            <Route
              path="applications/:applicationId"
              element={<ApplicationDetailsPage />}
            />

            {/* Inbox */}
            <Route path="inbox" element={<InboxOverviewPage />} />
            <Route path="inbox/messages" element={<InboxMessagesPage />} />
            <Route
              path="inbox/threads/:threadId"
              element={<InboxThreadPage />}
            />
            <Route path="inbox/drafts" element={<InboxDraftsPage />} />
            <Route path="inbox/compose" element={<InboxComposePage />} />

            {/* Career Development */}
            <Route path="development" element={<DevelopmentOverviewPage />} />
            <Route
              path="development/assessments"
              element={<SkillsAssessmentPage />}
            />
            <Route path="development/gaps" element={<SkillGapAnalysisPage />} />
            <Route
              path="development/roadmap"
              element={<LearningRoadmapPage />}
            />
            <Route
              path="development/resources"
              element={<LearningResourcesPage />}
            />
            <Route path="development/milestones" element={<MilestonesPage />} />

            {/* Interviews & Offers */}
            <Route path="interviews" element={<InterviewOverviewPage />} />
            <Route
              path="interviews/calendar"
              element={<InterviewCalendarPage />}
            />
            <Route
              path="interviews/practice"
              element={<InterviewPracticePage />}
            />
            <Route
              path="interviews/:interviewId"
              element={<InterviewDetailsPage />}
            />
            <Route
              path="interviews/:interviewId/prep"
              element={<InterviewPrepPage />}
            />
            <Route path="offers" element={<OffersPage />} />
            <Route path="offers/compare" element={<OfferComparisonPage />} />

            {/* Notifications & Settings */}
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<SettingsAccountPage />} />
            <Route
              path="settings/personal"
              element={<SettingsPersonalPage />}
            />
            <Route
              path="settings/security"
              element={<SettingsSecurityPage />}
            />
            <Route path="settings/privacy" element={<SettingsPrivacyPage />} />
            <Route
              path="settings/notifications"
              element={<SettingsNotificationsPage />}
            />
            <Route path="settings/ai" element={<SettingsAiPage />} />
            <Route
              path="settings/connections"
              element={<SettingsConnectionsPage />}
            />
            <Route
              path="settings/subscription"
              element={<SettingsSubscriptionPage />}
            />
            <Route
              path="settings/appearance"
              element={<SettingsAppearancePage />}
            />
            <Route path="help" element={<HelpPage />} />
            <Route
              path="admin"
              element={
                <RequireAdmin>
                  <AdminConsolePage />
                </RequireAdmin>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastViewport />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
