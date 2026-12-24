# OPACT Feature Matrix (Screens & Routes)

Every independent workflow uses a dedicated screen (`1 Screen = 1 Primary Purpose`):

1. **Auth & Onboarding**: `/`, `/register`, `/login`, `/verify-email`, `/forgot-password`, `/reset-password`, `/onboarding` (6-step setup).
2. **Overview Dashboard**: `/app` (Briefing, profile completion, priority tasks, opportunity highlights, application stats, upcoming interviews, follow-ups, recent activity).
3. **My Career**: `/app/career` (Overview), `/app/career/profile`, `/app/career/experience`, `/app/career/education`, `/app/career/skills`, `/app/career/certifications`, `/app/career/projects`, `/app/career/preferences`, `/app/career/goals`.
4. **Opportunities**: `/app/opportunities` (Overview), `/app/opportunities/discover`, `/app/opportunities/:jobId`, `/app/opportunities/saved`, `/app/opportunities/recommended`, `/app/opportunities/compare`, `/app/opportunities/prepare/:jobId`.
5. **Companies**: `/app/companies` (Overview), `/app/companies/directory`, `/app/companies/saved`, `/app/companies/:companyId` (Overview), `/app/companies/:companyId/people`, `/app/companies/:companyId/departments`, `/app/companies/:companyId/departments/:departmentId`, `/app/companies/:companyId/departments/:departmentId/people`, `/app/companies/:companyId/jobs`, `/app/people/:personId` (Individual Person Profile).
6. **Network**: `/app/network` (Overview), `/app/network/people`, `/app/network/requests`, `/app/network/suggested`, `/app/network/graph`.
7. **Relationships**: `/app/relationships` (Overview), `/app/relationships/contacts`, `/app/relationships/contacts/:contactId`, `/app/relationships/interactions`, `/app/relationships/follow-ups`, `/app/relationships/categories`, `/app/relationships/notes`.
8. **Applications**: `/app/applications` (Overview), `/app/applications/list`, `/app/applications/board` (Kanban), `/app/applications/:applicationId`, `/app/applications/calendar`, `/app/applications/analytics`.
9. **AI Assistant**: `/app/ai` (Home), `/app/ai/chat/:conversationId`, `/app/ai/saved`, `/app/ai/preferences`, `/app/ai/usage`.
10. **Inbox**: `/app/inbox` (Overview), `/app/inbox/messages`, `/app/inbox/threads/:threadId`, `/app/inbox/drafts`, `/app/inbox/compose`.
11. **Career Development**: `/app/development` (Overview), `/app/development/assessments`, `/app/development/gaps`, `/app/development/roadmap`, `/app/development/resources`, `/app/development/milestones`.
12. **Interviews & Offers**: `/app/interviews` (Overview), `/app/interviews/calendar`, `/app/interviews/:interviewId`, `/app/interviews/:interviewId/prep`, `/app/interviews/practice`, `/app/offers`, `/app/offers/compare`.
13. **Notifications**: `/app/notifications`.
14. **Settings**: `/app/settings` (Account), `/app/settings/personal`, `/app/settings/security`, `/app/settings/privacy`, `/app/settings/notifications`, `/app/settings/ai`, `/app/settings/connections`, `/app/settings/subscription`, `/app/settings/appearance`, `/app/help`.
