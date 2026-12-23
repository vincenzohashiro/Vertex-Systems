import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import MarketingLayout from './components/marketing/MarketingLayout'
import NotFramed from './components/NotFramed'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './lib/AuthContext'
import ChangePassword from './pages/ChangePassword'
import ForgotPassword from './pages/ForgotPassword'
import Register from './pages/Register'
import Login from './pages/Login'
import { CrmModeContext, DEMO_CRM, REAL_CRM } from './lib/crmMode'
import Home from './pages/marketing/Home'
import About from './pages/marketing/About'
import Contact from './pages/marketing/Contact'
import DivisionPage from './pages/marketing/DivisionPage'
import ZelvariaCaseStudy from './pages/marketing/ZelvariaCaseStudy'
import SmartPowerBankCaseStudy from './pages/marketing/SmartPowerBankCaseStudy'
import BookingStub from './pages/systems/BookingStub'
import OperationsStub from './pages/systems/OperationsStub'
import AutomationStub from './pages/systems/AutomationStub'
import PosStub from './pages/systems/PosStub'
import TeamIndex from './pages/team/TeamIndex'
import JasonSemenseProfile from './pages/team/JasonSemenseProfile'
import JohnDelacruzProfile from './pages/team/JohnDelacruzProfile'
import VincentMangaliliProfile from './pages/team/VincentMangaliliProfile'


// The CRM (the site's back office) loads only when someone opens it, so
// website visitors never download it. The public site and the small sign-in
// pages stay in the main bundle, so moving between sign-in screens never flickers.
const Layout = lazy(() => import('./components/Layout'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Leads = lazy(() => import('./pages/Leads'))
const AddLead = lazy(() => import('./pages/AddLead'))
const Customers = lazy(() => import('./pages/Customers'))
const Appointments = lazy(() => import('./pages/Appointments'))
const Tasks = lazy(() => import('./pages/Tasks'))
const Notes = lazy(() => import('./pages/Notes'))
const ActivityPage = lazy(() => import('./pages/ActivityPage'))
const Reports = lazy(() => import('./pages/Reports'))
const Finance = lazy(() => import('./pages/Finance'))
const Team = lazy(() => import('./pages/Team'))
const TimeTracker = lazy(() => import('./pages/TimeTracker'))

function Loading() {
  return <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm text-slate-400 dark:bg-slate-950">Loading...</div>
}

// The CRM's pages, mounted under a base path. Time and Team need real accounts,
// so they only exist in the real CRM.
function crmPages(base: string, realCrm: boolean) {
  const pages = [
    { path: '', element: <Dashboard /> },
    { path: '/leads', element: <Leads /> },
    { path: '/leads/new', element: <AddLead /> },
    { path: '/customers', element: <Customers /> },
    { path: '/appointments', element: <Appointments /> },
    { path: '/tasks', element: <Tasks /> },
    { path: '/notes', element: <Notes /> },
    { path: '/activity', element: <ActivityPage /> },
    { path: '/reports', element: <Reports /> },
    { path: '/finance', element: <Finance /> },
    ...(realCrm
      ? [
          { path: '/time', element: <TimeTracker /> },
          { path: '/team', element: <Team /> },
        ]
      : []),
  ]
  return pages.map((page) => <Route key={page.path} path={`${base}${page.path}`} element={page.element} />)
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<MarketingLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/technologies" element={<DivisionPage key="technologies" division="technologies" />} />
            <Route path="/operations" element={<DivisionPage key="operations" division="operations" />} />
            <Route path="/marketing" element={<DivisionPage key="marketing" division="marketing" />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            {/* The old inquiry page address, still in shared links and emails. */}
            <Route path="/inquiries" element={<Navigate to="/contact" replace />} />
            <Route path="/work/zelvaria" element={<ZelvariaCaseStudy />} />
            <Route path="/work/smart-power-bank" element={<SmartPowerBankCaseStudy />} />
            <Route path="/systems/booking" element={<BookingStub />} />
            <Route path="/systems/operations" element={<OperationsStub />} />
            <Route path="/systems/automation" element={<AutomationStub />} />
            <Route path="/systems/pos" element={<PosStub />} />
            <Route path="/team" element={<TeamIndex />} />
            <Route path="/team/john-peterson-delacruz" element={<JohnDelacruzProfile />} />
            <Route path="/team/jamaica-faith-betita" element={<Navigate to="/team/john-peterson-delacruz" replace />} />
            <Route path="/team/jason-semense" element={<JasonSemenseProfile />} />
            <Route path="/team/vincent-mangalili" element={<VincentMangaliliProfile />} />
          </Route>

          <Route element={<NotFramed />}>
            <Route path="/systems/crm/login" element={<Login />} />
            <Route path="/systems/crm/register" element={<Register />} />
            <Route path="/systems/crm/forgot-password" element={<ForgotPassword />} />
            <Route path="/systems/crm/reset-password" element={<ChangePassword />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/systems/crm/password" element={<ChangePassword />} />
              <Route element={<CrmModeContext.Provider value={REAL_CRM}><Layout /></CrmModeContext.Provider>}>
                {crmPages('/systems/crm', true)}
              </Route>
            </Route>
          </Route>

          {/* Public portfolio demo: sample data only, no login, nothing saved. */}
          <Route element={<CrmModeContext.Provider value={DEMO_CRM}><Layout /></CrmModeContext.Provider>}>
            {crmPages('/demo/crm', false)}
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </HashRouter>
    </AuthProvider>
  )
}
