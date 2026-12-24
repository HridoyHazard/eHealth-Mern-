import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "react-bootstrap";
import { FaUserPlus } from "react-icons/fa";
import { toast } from "react-toastify";
import Message from "../../components/Message";
import { useAcceptInviteMutation } from "../../slices/orgsApiSlice";

const InviteAccept = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [acceptInvite, { isLoading }] = useAcceptInviteMutation();
  const [error, setError] = useState("");

  const acceptHandler = async () => {
    setError("");
    try {
      const res = await acceptInvite(token).unwrap();
      localStorage.setItem("workspaceOrg", String(res.membership.org));
      toast.success("Invitation accepted");
      navigate("/workspace", { replace: true });
    } catch (err) {
      setError(err?.data?.message || "Unable to accept this invitation.");
    }
  };

  return (
    <div className="eh-container eh-page">
      <div className="eh-card eh-card-pad" style={{ maxWidth: 560, margin: "0 auto" }}>
        <h1 style={{ fontSize: "1.5rem" }}>Workspace invitation</h1>
        <p className="eh-muted mb-4">
          You have been invited to join a pharmacy workspace on eHealth as a staff
          member.
        </p>
        {error && <Message variant="danger">{error}</Message>}
        <Button variant="primary" onClick={acceptHandler} disabled={isLoading}>
          <FaUserPlus className="me-2" />
          {isLoading ? "Accepting..." : "Accept invitation"}
        </Button>
      </div>
    </div>
  );
};

export default InviteAccept;
