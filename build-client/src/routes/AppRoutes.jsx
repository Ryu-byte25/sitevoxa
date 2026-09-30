import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import ProtectedRoute from "@/routes/ProtectedRoute";
import RoleRoute from "@/routes/RoleRoute";
import { useAuth } from "@/context/AuthContext";

const Dashboard=lazy(()=>import("@/pages/Dashboard")); const RoleDashboard=lazy(()=>import("@/pages/RoleDashboard")); const Projects=lazy(()=>import("@/pages/Projects")); const Notifications=lazy(()=>import("@/pages/Notifications")); const ProjectDetails=lazy(()=>import("@/pages/ProjectDetails")); const AssignedProjectDetails=lazy(()=>import("@/pages/AssignedProjectDetails")); const ProjectProgress=lazy(()=>import("@/pages/ProjectProgress")); const Tasks=lazy(()=>import("@/pages/Tasks")); const Workers=lazy(()=>import("@/pages/Workers")); const Clients=lazy(()=>import("@/pages/Clients")); const ClientDetails=lazy(()=>import("@/pages/ClientDetails")); const Directory=lazy(()=>import("@/pages/Directory")); const Documents=lazy(()=>import("@/pages/Documents")); const Messages=lazy(()=>import("@/pages/Messages")); const Reports=lazy(()=>import("@/pages/Reports")); const Calendar=lazy(()=>import("@/pages/Calendar")); const Settings=lazy(()=>import("@/pages/Settings")); const MemberSettings=lazy(()=>import("@/pages/MemberSettings")); const Billing=lazy(()=>import("@/pages/Billing")); const PaymentSuccess=lazy(()=>import("@/pages/PaymentSuccess")); const ERP=lazy(()=>import("@/pages/ERP")); const Procurement=lazy(()=>import("@/pages/Procurement")); const Tenders=lazy(()=>import("@/pages/Tenders")); const Budget=lazy(()=>import("@/pages/Budget")); const BudgetOverview=lazy(()=>import("@/pages/BudgetOverview")); const SiteMode=lazy(()=>import("@/pages/SiteMode")); const SyncCenter=lazy(()=>import("@/pages/SyncCenter")); const Weather=lazy(()=>import("@/pages/Weather"));
const Login=lazy(()=>import("@/pages/auth/Login")); const Register=lazy(()=>import("@/pages/auth/Register")); const AcceptInvitation=lazy(()=>import("@/pages/auth/AcceptInvitation")); const ForgotPassword=lazy(()=>import("@/pages/auth/ForgotPassword")); const ResetPassword=lazy(()=>import("@/pages/auth/ResetPassword"));

const ALL_ROLES=["owner","admin","project_manager","site_engineer","worker","client"];
const FIELD_ROLES=["owner","admin","project_manager","site_engineer","worker"];
const PROJECT_ROLES=["owner","admin","project_manager","site_engineer","worker","client"];
const MANAGEMENT_ROLES=["owner","admin","project_manager"];

function RouteLoader(){return <div className="flex min-h-[40vh] items-center justify-center px-6" role="status"><div className="flex items-center gap-3 text-sm text-muted-foreground"><span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-r-transparent"/>Loading SiteVoxa…</div></div>}
function Home(){const {roleName}=useAuth();return ["owner","admin"].includes(String(roleName||"").toLowerCase())?<Dashboard/>:<RoleDashboard/>}
function SettingsHome(){const {roleName,role}=useAuth();const name=String(roleName||role?.name||"").toLowerCase();return ["owner","admin","administrator"].includes(name)?<Settings/>:<MemberSettings/>}
function ProjectHome(){const {roleName,role}=useAuth();const name=String(roleName||role?.name||"").toLowerCase();return ["owner","admin","project_manager"].includes(name)?<ProjectDetails/>:<AssignedProjectDetails/>}

export default function AppRoutes(){return <BrowserRouter><Suspense fallback={<RouteLoader/>}><Routes>
<Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/><Route path="/accept-invitation" element={<AcceptInvitation/>}/><Route path="/forgot-password" element={<ForgotPassword/>}/><Route path="/reset-password" element={<ResetPassword/>}/>
<Route element={<ProtectedRoute/>}><Route path="payment-success" element={<PaymentSuccess/>}/><Route element={<AppLayout/>}>
<Route index element={<Home/>}/>
<Route element={<RoleRoute allowedRoles={ALL_ROLES}/>}> <Route path="notifications" element={<Notifications/>}/><Route path="sync" element={<SyncCenter/>}/><Route path="weather" element={<Weather/>}/><Route path="calendar" element={<Calendar/>}/><Route path="settings" element={<SettingsHome/>}/><Route path="directory" element={<Directory/>}/> </Route>
<Route element={<RoleRoute allowedRoles={PROJECT_ROLES}/>}> <Route path="projects" element={<Projects/>}/><Route path="projects/:projectId" element={<ProjectHome/>}/> </Route>
<Route element={<RoleRoute allowedRoles={MANAGEMENT_ROLES}/>}> <Route path="projects/:projectId/progress" element={<ProjectProgress/>}/> </Route>
<Route element={<RoleRoute allowedRoles={FIELD_ROLES}/>}> <Route path="site-mode" element={<SiteMode/>}/><Route path="tasks" element={<Tasks/>}/><Route path="projects/:projectId/tasks" element={<Tasks/>}/><Route path="documents" element={<Documents/>}/><Route path="messages" element={<Messages/>}/> </Route>
<Route element={<RoleRoute allowedRoles={["owner","admin","project_manager","client"]}/>}> <Route path="projects/:projectId/budget" element={<Budget/>}/> </Route>
<Route element={<RoleRoute allowedRoles={MANAGEMENT_ROLES}/>}> <Route path="budget" element={<BudgetOverview/>}/><Route path="clients" element={<Clients/>}/><Route path="clients/:clientId" element={<ClientDetails/>}/><Route path="reports" element={<Reports/>}/><Route path="tenders" element={<Tenders/>}/><Route path="workers" element={<Workers/>}/> </Route>
<Route element={<RoleRoute allowedRoles={["owner","admin","project_manager","site_engineer"]}/>}> <Route path="erp" element={<ERP/>}/><Route path="procurement" element={<Procurement/>}/> </Route>
<Route element={<RoleRoute allowedRoles={["owner","admin"]}/>}> <Route path="billing" element={<Billing/>}/> </Route>
</Route></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes></Suspense></BrowserRouter>}
