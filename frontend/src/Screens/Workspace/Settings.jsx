import { useEffect, useState } from "react";
import { Button, Form } from "react-bootstrap";
import { FaArrowLeft } from "react-icons/fa";
import { Link, useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import Loader from "../../components/Loader";
import Message from "../../components/Message";
import {
  useGetWorkspaceOrgQuery,
  useUpdateWorkspaceOrgMutation,
} from "../../slices/workspaceApiSlice";

const Settings = () => {
  const { isOwner, isPending } = useOutletContext();
  const { data, isLoading, error } = useGetWorkspaceOrgQuery();
  const [updateOrg, { isLoading: saving }] = useUpdateWorkspaceOrgMutation();
  const [form, setForm] = useState({ name: "", phone: "", address: "", city: "" });

  useEffect(() => {
    const org = data?.organization;
    if (org) {
      setForm({
        name: org.name || "",
        phone: org.contact?.phone || "",
        address: org.contact?.address || "",
        city: org.contact?.city || "",
      });
    }
  }, [data]);

  if (!isOwner) {
    return (
      <Message variant="warning">Only the pharmacy owner can change settings.</Message>
    );
  }
  if (isLoading) return <Loader text="Loading settings..." />;
  if (error) {
    return (
      <Message variant="danger">
        {error?.data?.message || "Unable to load settings."}
      </Message>
    );
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      await updateOrg({
        name: form.name,
        contact: { phone: form.phone, address: form.address, city: form.city },
      }).unwrap();
      toast.success("Pharmacy details updated");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to update pharmacy details");
    }
  };

  return (
    <>
      <Link to="/workspace" className="btn btn-light btn-sm mb-3">
        <FaArrowLeft className="me-2" /> Back to overview
      </Link>
      <div className="eh-card eh-card-pad" style={{ maxWidth: 720 }}>
        <h2 className="eh-card-title mb-2">Pharmacy settings</h2>
        <p className="eh-muted mb-4">
          Shown to patients on the storefront and used for billing contact details.
        </p>
        {isPending && (
          <Message variant="info">
            Settings can be edited after your pharmacy is approved.
          </Message>
        )}
        <Form onSubmit={submitHandler}>
          <Form.Group className="mb-3" controlId="settings-name">
            <Form.Label>Pharmacy name</Form.Label>
            <Form.Control
              type="text"
              required
              value={form.name}
              onChange={set("name")}
              disabled={isPending}
            />
          </Form.Group>
          <div className="row g-3">
            <div className="col-md-6">
              <Form.Group controlId="settings-phone">
                <Form.Label>Phone</Form.Label>
                <Form.Control
                  type="tel"
                  value={form.phone}
                  onChange={set("phone")}
                  disabled={isPending}
                />
              </Form.Group>
            </div>
            <div className="col-md-6">
              <Form.Group controlId="settings-city">
                <Form.Label>City</Form.Label>
                <Form.Control
                  type="text"
                  value={form.city}
                  onChange={set("city")}
                  disabled={isPending}
                />
              </Form.Group>
            </div>
          </div>
          <Form.Group className="mt-3 mb-4" controlId="settings-address">
            <Form.Label>Address</Form.Label>
            <Form.Control
              type="text"
              value={form.address}
              onChange={set("address")}
              disabled={isPending}
            />
          </Form.Group>
          <Button type="submit" variant="primary" disabled={saving || isPending}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </Form>
      </div>
    </>
  );
};

export default Settings;
