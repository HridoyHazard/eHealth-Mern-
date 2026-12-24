import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import Loader from "./Loader";
import { useGetWorkspaceMeQuery } from "../slices/orgsApiSlice";

const WorkspaceRoute = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const location = useLocation();
  const { data: memberships, isLoading, isFetching } = useGetWorkspaceMeQuery(undefined, {
    skip: !userInfo,
  });

  useEffect(() => {
    if (!memberships?.length) return;
    const stored = localStorage.getItem("workspaceOrg");
    const valid = memberships.some((m) => String(m.orgId) === stored);
    if (!valid) localStorage.setItem("workspaceOrg", String(memberships[0].orgId));
  }, [memberships]);

  if (!userInfo) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  if (isLoading || (isFetching && !memberships?.length)) {
    return <Loader text="Loading workspace..." />;
  }
  if (!memberships?.length) return <Navigate to="/for-pharmacies" replace />;
  return <Outlet />;
};

export default WorkspaceRoute;
