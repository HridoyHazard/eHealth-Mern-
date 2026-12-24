import { useState } from "react";
import { Button, Form } from "react-bootstrap";
import { FaUserPlus, FaTrash, FaCopy, FaUsers } from "react-icons/fa";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import PageHeader from "../../components/PageHeader";
import Message from "../../components/Message";
import EmptyState from "../../components/EmptyState";
import { TableSkeleton } from "../../components/Loader";
import { formatDate } from "../../utils/format";
import {
  useGetWorkspaceStaffQuery,
  useInviteStaffMutation,
  useRemoveStaffMutation,
  useGetBillingQuery,
} from "../../slices/workspaceApiSlice";

const Staff = () => {
  const { data: staff = [], isLoading, error } = useGetWorkspaceStaffQuery();
  const { data: billing } = useGetBillingQuery();
  const [inviteStaff, { isLoading: inviting }] = useInviteStaffMutation();
  const [removeStaff, { isLoading: removing }] = useRemoveStaffMutation();
  const [email, setEmail] = useState("");
  const [inviteLink, setInviteLink] = useState("");

  const inviteHandler = async (e) => {
    e.preventDefault();
    try {
      const res = await inviteStaff({ email }).unwrap();
      setInviteLink(res.inviteUrl || "");
      setEmail("");
      toast.success("Invitation sent");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to send invitation");
    }
  };

  const removeHandler = async (membership) => {
    const confirm = await Swal.fire({
      title: "Remove member?",
      text: `${membership.email} will lose access to this workspace.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Remove",
      confirmButtonColor: "#e11d48",
    });
    if (!confirm.isConfirmed) return;
    try {
      await removeStaff(membership._id).unwrap();
      toast.success("Member removed");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to remove member");
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      toast.success("Invite link copied");
    } catch {
      toast.info("Copy the link manually");
    }
  };

  const usage = billing?.usage?.staff;
  const limit = billing?.limits?.maxStaff;

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Staff"
        subtitle={
          limit !== undefined
            ? `${usage ?? 0} of ${limit} staff seats used on your ${billing.plan} plan.`
            : "Invite staff to help manage inventory and orders."
        }
      />

      <div className="eh-card eh-card-pad mb-4" style={{ maxWidth: 720 }}>
        <h2 className="eh-card-title mb-3">Invite a staff member</h2>
        {inviteLink && (
          <Message variant="success">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="text-break">Share this invite link:</span>
              <code className="text-break">{inviteLink}</code>
              <Button type="button" size="sm" variant="light" onClick={copyLink}>
                <FaCopy className="me-1" /> Copy
              </Button>
            </div>
          </Message>
        )}
        <Form onSubmit={inviteHandler} className="d-flex flex-wrap gap-2 align-items-end">
          <Form.Group controlId="invite-email" className="flex-grow-1" style={{ minWidth: 220 }}>
            <Form.Label>Email address</Form.Label>
            <Form.Control
              type="email"
              required
              placeholder="staff@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Form.Group>
          <Button type="submit" variant="primary" disabled={inviting}>
            <FaUserPlus className="me-2" /> {inviting ? "Sending..." : "Send invite"}
          </Button>
        </Form>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <Message variant="danger">
          {error?.data?.message || "Unable to load staff."}
        </Message>
      ) : staff.length === 0 ? (
        <EmptyState icon={<FaUsers />} title="No staff yet" message="Invite your first team member above." />
      ) : (
        <div className="eh-table-wrap eh-table-responsive">
          <table className="eh-ws-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Role</th>
                <th>Status</th>
                <th>Invited / joined</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((m) => {
                const expired =
                  m.status === "invited" &&
                  m.inviteExpiresAt &&
                  new Date(m.inviteExpiresAt).getTime() <= Date.now();
                return (
                  <tr key={m._id}>
                    <td>
                      <div>{m.user?.name || m.email}</div>
                      <div className="eh-text-xs eh-muted">{m.email}</div>
                    </td>
                    <td className="text-capitalize">{m.role}</td>
                    <td>
                      <span
                        className={`eh-badge ${
                          m.status === "active"
                            ? "eh-badge-success"
                            : expired
                              ? "eh-badge-danger"
                              : "eh-badge-warning"
                        }`}
                      >
                        {m.status === "active" ? "Active" : expired ? "Invite expired" : "Invited"}
                      </span>
                    </td>
                    <td>{formatDate(m.createdAt)}</td>
                    <td className="text-end">
                      {m.role !== "owner" && (
                        <Button
                          type="button"
                          variant="light"
                          size="sm"
                          disabled={removing}
                          onClick={() => removeHandler(m)}
                          aria-label={`Remove ${m.email}`}
                        >
                          <FaTrash />
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default Staff;
