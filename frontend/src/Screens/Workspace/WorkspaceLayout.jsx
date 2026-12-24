import { useMemo } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { FaStore, FaClock, FaCheckCircle, FaExclamationTriangle } from "react-icons/fa";
import Loader from "../../components/Loader";
import Message from "../../components/Message";
import { apiSlice } from "../../slices/apiSlice";
import { useGetWorkspaceMeQuery } from "../../slices/orgsApiSlice";
import { useGetWorkspaceOrgQuery } from "../../slices/workspaceApiSlice";
import { formatDate } from "../../utils/format";

const daysLeft = (date) =>
  Math.max(0, Math.ceil((new Date(date).getTime() - Date.now()) / (24 * 60 * 60 * 1000)));

const WorkspaceLayout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { data: memberships } = useGetWorkspaceMeQuery();
  const { data: orgData, isLoading, error } = useGetWorkspaceOrgQuery();

  const selectedId = localStorage.getItem("workspaceOrg");
  const current = useMemo(() => {
    if (!memberships?.length) return null;
    return (
      memberships.find((m) => String(m.orgId) === selectedId) || memberships[0]
    );
  }, [memberships, selectedId]);

  if (isLoading) return <Loader text="Loading workspace..." />;
  if (error) {
    return (
      <div className="eh-container eh-page">
        <Message variant="danger">
          {error?.data?.message || "Unable to load your workspace."}
        </Message>
      </div>
    );
  }

  const org = orgData?.organization;
  const isOwner = current?.role === "owner";
  const isPending = org?.status === "pending";
  const isSuspended = org?.status === "suspended";
  const isExpired = orgData?.isExpired;
  const isTrial = org?.plan === "trial";

  let stateBadge = null;
  if (isPending) {
    stateBadge = (
      <span className="eh-ws-state eh-ws-state-pending">
        <FaClock /> Awaiting approval
      </span>
    );
  } else if (isSuspended) {
    stateBadge = (
      <span className="eh-ws-state eh-ws-state-expired">
        <FaExclamationTriangle /> Suspended
      </span>
    );
  } else if (isExpired) {
    stateBadge = (
      <span className="eh-ws-state eh-ws-state-expired">
        <FaExclamationTriangle /> Subscription expired
      </span>
    );
  } else if (isTrial && org?.trialEndsAt) {
    stateBadge = (
      <span className="eh-ws-state eh-ws-state-trial">
        <FaClock /> Trial ends in {daysLeft(org.trialEndsAt)} day
        {daysLeft(org.trialEndsAt) === 1 ? "" : "s"}
      </span>
    );
  } else if (org?.currentPeriodEnd) {
    stateBadge = (
      <span className="eh-ws-state eh-ws-state-active">
        <FaCheckCircle /> Active until {formatDate(org.currentPeriodEnd)}
      </span>
    );
  }

  const switchOrg = (e) => {
    localStorage.setItem("workspaceOrg", e.target.value);
    dispatch(apiSlice.util.resetApiState());
    navigate("/workspace");
  };

  return (
    <div className="eh-container eh-page eh-ws-shell">
      <div className="eh-ws-top">
        <div className="eh-ws-strip">
          <span className="eh-ws-org">
            <FaStore className="me-2" style={{ color: "var(--eh-primary)" }} />
            {org?.name}
          </span>
          {memberships?.length > 1 && (
            <select
              className="form-select form-select-sm"
              style={{ width: "auto" }}
              aria-label="Switch organization"
              value={String(current?.orgId || "")}
              onChange={switchOrg}
            >
              {memberships.map((m) => (
                <option key={m.orgId} value={m.orgId}>
                  {m.orgName}
                </option>
              ))}
            </select>
          )}
          {stateBadge}
          {isOwner && (isExpired || isTrial) && !isPending && !isSuspended && (
            <NavLink to="/workspace/billing" className="btn btn-primary btn-sm">
              {isExpired ? "Renew now" : "Upgrade / renew"}
            </NavLink>
          )}
        </div>

        {isPending && (
          <Message variant="info">
            Your pharmacy is awaiting approval. You will be able to add medicines and
            invite staff once it is activated.
          </Message>
        )}
        {isSuspended && (
          <Message variant="danger">
            This workspace is suspended. Contact eHealth support to reactivate it.
          </Message>
        )}
        {!isPending && !isSuspended && isExpired && (
          <Message variant="warning">
            Your subscription has expired. Your workspace is read-only and your products
            are hidden from the storefront until you renew.
          </Message>
        )}
      </div>

      <nav className="eh-ws-tabs" aria-label="Workspace">
        <NavLink to="/workspace" end className={({ isActive }) => `eh-ws-tab ${isActive ? "active" : ""}`}>
          Overview
        </NavLink>
        {!isPending && (
          <>
            <NavLink to="/workspace/medicines" className={({ isActive }) => `eh-ws-tab ${isActive ? "active" : ""}`}>
              Medicines
            </NavLink>
            <NavLink to="/workspace/orders" className={({ isActive }) => `eh-ws-tab ${isActive ? "active" : ""}`}>
              Orders
            </NavLink>
          </>
        )}
        {isOwner && !isPending && (
          <NavLink to="/workspace/staff" className={({ isActive }) => `eh-ws-tab ${isActive ? "active" : ""}`}>
            Staff
          </NavLink>
        )}
        {isOwner && !isPending && (
          <NavLink to="/workspace/billing" className={({ isActive }) => `eh-ws-tab ${isActive ? "active" : ""}`}>
            Billing
          </NavLink>
        )}
        {isOwner && (
          <NavLink to="/workspace/settings" className={({ isActive }) => `eh-ws-tab ${isActive ? "active" : ""}`}>
            Settings
          </NavLink>
        )}
      </nav>

      {isSuspended ? null : <Outlet context={{ org, isOwner, isPending, isExpired, role: current?.role }} />}
    </div>
  );
};

export default WorkspaceLayout;
