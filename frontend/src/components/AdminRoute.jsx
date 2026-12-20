import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

const AdminRoute = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const location = useLocation();

  if (userInfo && userInfo.isAdmin) return <Outlet />;

  // Signed-in non-admins are sent to their dashboard; guests to sign in.
  if (userInfo) return <Navigate to="/" replace />;

  const redirect = encodeURIComponent(location.pathname + location.search);
  return <Navigate to={`/login?redirect=${redirect}`} replace />;
};

export default AdminRoute;
