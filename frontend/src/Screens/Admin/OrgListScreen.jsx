import { Link } from "react-router-dom";
import { Table, Button } from "react-bootstrap";
import { FaStore, FaEdit, FaCheck, FaBan, FaUndo } from "react-icons/fa";
import { toast } from "react-toastify";
import PageHeader from "../../components/PageHeader";
import Message from "../../components/Message";
import EmptyState from "../../components/EmptyState";
import { TableSkeleton } from "../../components/Loader";
import { formatDate } from "../../utils/format";
import { useGetOrgsQuery, useUpdateOrgMutation } from "../../slices/orgsApiSlice";

const statusClass = {
  pending: "eh-badge-warning",
  active: "eh-badge-success",
  suspended: "eh-badge-danger",
};

const OrgListScreen = () => {
  const { data: orgs = [], isLoading, error } = useGetOrgsQuery();
  const [updateOrg, { isLoading: updating }] = useUpdateOrgMutation();

  const act = async (org, action, message) => {
    try {
      await updateOrg({ orgId: org._id, action }).unwrap();
      toast.success(message);
    } catch (err) {
      toast.error(err?.data?.message || "Unable to update pharmacy");
    }
  };

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Admin"
        title="Pharmacies"
        subtitle="Approve, suspend and manage pharmacy workspaces and their subscriptions."
      />

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <Message variant="danger">
          {error?.data?.message || "Unable to load pharmacies."}
        </Message>
      ) : orgs.length === 0 ? (
        <EmptyState
          icon={<FaStore />}
          title="No pharmacies yet"
          message="Pharmacies that register will appear here for approval."
        />
      ) : (
        <div className="eh-table-wrap eh-table-responsive">
          <Table className="eh-table">
            <thead>
              <tr>
                <th>Pharmacy</th>
                <th>Owner</th>
                <th>Status</th>
                <th>Plan</th>
                <th>Ends</th>
                <th>Usage</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orgs.map((org) => (
                <tr key={org._id}>
                  <td>
                    <strong style={{ color: "var(--eh-ink)" }}>{org.name}</strong>
                    <div className="eh-text-xs eh-muted">/{org.slug}</div>
                  </td>
                  <td>
                    <div>{org.owner?.name || "—"}</div>
                    <div className="eh-text-xs eh-muted">{org.owner?.email}</div>
                  </td>
                  <td>
                    <span className={`eh-badge ${statusClass[org.status] || "eh-badge-warning"}`}>
                      {org.status}
                    </span>
                  </td>
                  <td className="text-capitalize">
                    {org.plan}
                    <div className="eh-text-xs eh-muted">{org.subscriptionStatus}</div>
                  </td>
                  <td>{formatDate(org.plan === "trial" ? org.trialEndsAt : org.currentPeriodEnd)}</td>
                  <td>
                    {org.medicinesCount} meds
                    <div className="eh-text-xs eh-muted">{org.ordersCount} orders</div>
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex flex-wrap gap-2 justify-content-end">
                      {org.status === "pending" && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={updating}
                          onClick={() => act(org, "approve", "Pharmacy approved; 14-day trial started")}
                        >
                          <FaCheck className="me-1" /> Approve
                        </Button>
                      )}
                      {org.status === "active" && (
                        <Button
                          type="button"
                          variant="light"
                          size="sm"
                          disabled={updating}
                          onClick={() => act(org, "suspend", "Pharmacy suspended")}
                        >
                          <FaBan className="me-1" /> Suspend
                        </Button>
                      )}
                      {org.status === "suspended" && (
                        <Button
                          type="button"
                          variant="light"
                          size="sm"
                          disabled={updating}
                          onClick={() => act(org, "reactivate", "Pharmacy reactivated")}
                        >
                          <FaUndo className="me-1" /> Reactivate
                        </Button>
                      )}
                      <Link to={`/admin/org/${org._id}/edit`} className="btn btn-light btn-sm">
                        <FaEdit className="me-1" /> Edit
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default OrgListScreen;
