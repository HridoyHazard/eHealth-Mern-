import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button, Form } from "react-bootstrap";
import { FaArrowLeft } from "react-icons/fa";
import { toast } from "react-toastify";
import Loader from "../../components/Loader";
import Message from "../../components/Message";
import { useGetOrgsQuery, useUpdateOrgMutation } from "../../slices/orgsApiSlice";
import { formatDate } from "../../utils/format";

const toDateInput = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

const OrgEditScreen = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: orgs = [], isLoading, error } = useGetOrgsQuery();
  const [updateOrg, { isLoading: saving }] = useUpdateOrgMutation();
  const org = orgs.find((o) => String(o._id) === String(id));

  const [form, setForm] = useState({
    plan: "trial",
    subscriptionStatus: "trialing",
    trialEndsAt: "",
    currentPeriodEnd: "",
  });

  useEffect(() => {
    if (org) {
      setForm({
        plan: org.plan || "trial",
        subscriptionStatus: org.subscriptionStatus || "trialing",
        trialEndsAt: toDateInput(org.trialEndsAt),
        currentPeriodEnd: toDateInput(org.currentPeriodEnd),
      });
    }
  }, [org]);

  if (isLoading) return <Loader text="Loading pharmacy..." />;
  if (error) {
    return (
      <div className="eh-container eh-page">
        <Message variant="danger">
          {error?.data?.message || "Unable to load pharmacies."}
        </Message>
      </div>
    );
  }
  if (!org) {
    return (
      <div className="eh-container eh-page">
        <Message variant="danger">Pharmacy not found.</Message>
        <Link to="/admin/orgs" className="btn btn-light">
          <FaArrowLeft className="me-2" /> Back to pharmacies
        </Link>
      </div>
    );
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submitHandler = async (e) => {
    e.preventDefault();
    const payload = {
      plan: form.plan,
      subscriptionStatus: form.subscriptionStatus,
    };
    if (form.trialEndsAt) payload.trialEndsAt = new Date(`${form.trialEndsAt}T23:59:59`).toISOString();
    if (form.currentPeriodEnd) {
      payload.currentPeriodEnd = new Date(`${form.currentPeriodEnd}T23:59:59`).toISOString();
    }
    try {
      await updateOrg({ orgId: id, ...payload }).unwrap();
      toast.success("Pharmacy updated");
      navigate("/admin/orgs");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to update pharmacy");
    }
  };

  return (
    <div className="eh-container eh-page">
      <Link to="/admin/orgs" className="btn btn-light btn-sm mb-3">
        <FaArrowLeft className="me-2" /> Back to pharmacies
      </Link>
      <div className="eh-card eh-card-pad" style={{ maxWidth: 720 }}>
        <h1 style={{ fontSize: "1.5rem" }}>{org.name}</h1>
        <p className="eh-muted mb-4">
          Status: <strong className="text-capitalize">{org.status}</strong> · Owner:{" "}
          {org.owner?.email} · Current end:{" "}
          {formatDate(org.plan === "trial" ? org.trialEndsAt : org.currentPeriodEnd)}
        </p>
        <Form onSubmit={submitHandler}>
          <div className="row g-3">
            <div className="col-md-6">
              <Form.Group controlId="org-plan">
                <Form.Label>Plan</Form.Label>
                <Form.Select value={form.plan} onChange={set("plan")}>
                  <option value="trial">Trial</option>
                  <option value="basic">Basic</option>
                </Form.Select>
              </Form.Group>
            </div>
            <div className="col-md-6">
              <Form.Group controlId="org-sub-status">
                <Form.Label>Subscription status</Form.Label>
                <Form.Select value={form.subscriptionStatus} onChange={set("subscriptionStatus")}>
                  <option value="trialing">Trialing</option>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                </Form.Select>
              </Form.Group>
            </div>
            <div className="col-md-6">
              <Form.Group controlId="org-trial-end">
                <Form.Label>Trial ends</Form.Label>
                <Form.Control
                  type="date"
                  value={form.trialEndsAt}
                  onChange={set("trialEndsAt")}
                />
              </Form.Group>
            </div>
            <div className="col-md-6">
              <Form.Group controlId="org-period-end">
                <Form.Label>Current period ends</Form.Label>
                <Form.Control
                  type="date"
                  value={form.currentPeriodEnd}
                  onChange={set("currentPeriodEnd")}
                />
              </Form.Group>
            </div>
          </div>
          <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
            <Button type="button" variant="light" onClick={() => navigate("/admin/orgs")}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </Form>
      </div>
    </div>
  );
};

export default OrgEditScreen;
