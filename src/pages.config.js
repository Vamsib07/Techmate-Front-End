import Home from "./pages/Home";
import RequestHelp from "./pages/RequestHelp";
import HelperSignup from "./pages/HelperSignup";
import Session from "./pages/Session";
import UserDashboard from "./pages/UserDashboard";
import HelperDashboard from "./pages/HelperDashboard";
import Inbox from "./pages/Inbox";
import AdminDashboard from "./pages/AdminDashboard";
import HelperDiscovery from "./pages/HelperDiscovery";
import HelperProfile from "./pages/HelperProfile";
import AIChatbot from "./pages/AIChatbot";
import HelperLogin from "./pages/HelperLogin";
import HelperOnboarding from "./pages/HelperOnboarding";
import HelperMessages from "./pages/HelperMessages";
import PayoutSettings from "./pages/PayoutSettings";
import SessionRecordings from "./pages/SessionRecordings";
import HelperProfileView from "./pages/HelperProfileView";
import HelperAccountSettings from "./pages/HelperAccountSettings";
import SessionDetail from "./pages/SessionDetail";
import HelperAssessment from "./pages/HelperAssessment";
import UserLogin from "./pages/UserLogin";
import UserSignup from "./pages/UserSignup";
import UserProfile from "./pages/UserProfile";
import HelperRequests from "./pages/HelperRequests";
import HelperCustomRequests from "./pages/HelperCustomRequests";
import VideoCall from "./pages/VideoCall";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyAccount from "./pages/VerifyAccount";
import __Layout from "./Layout.jsx";

export const PAGES = {
  Home: Home,
  RequestHelp: RequestHelp,
  HelperSignup: HelperSignup,
  Session: Session,
  UserDashboard: UserDashboard,
  HelperDashboard: HelperDashboard,
  Inbox: Inbox,
  AdminDashboard: AdminDashboard,
  HelperDiscovery: HelperDiscovery,
  HelperProfile: HelperProfile,
  CustomHelp: AIChatbot,
  HelperLogin: HelperLogin,
  HelperOnboarding: HelperOnboarding,
  HelperMessages: HelperMessages,
  PayoutSettings: PayoutSettings,
  SessionRecordings: SessionRecordings,
  HelperProfileView: HelperProfileView,
  HelperAccountSettings: HelperAccountSettings,
  SessionDetail: SessionDetail,
  HelperAssessment: HelperAssessment,
  UserLogin: UserLogin,
  UserSignup: UserSignup,
  UserProfile: UserProfile,
  HelperRequests: HelperRequests,
  HelperCustomRequests: HelperCustomRequests,
  VideoCall: VideoCall,
  ForgotPassword: ForgotPassword,
  VerifyAccount: VerifyAccount,
};

export const pagesConfig = {
  mainPage: "Home",
  Pages: PAGES,
  Layout: __Layout,
};
