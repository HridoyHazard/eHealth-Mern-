import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaStore, FaCheckCircle } from "react-icons/fa";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import Loader from "../../components/Loader";
import Message from "../../components/Message";
import {
  useCreateOrgMutation,
  useGetWorkspaceMeQuery,
} from "../../slices/orgsApiSlice";

const ForPharmacies = () => {
  const navigate = useNavigate();
  const { userInfo } = useSelector((state) => state.auth);
  const { data: memberships, isLoading } = useGetWorkspaceMeQuery(undefined, {
    skip: !userInfo,
  });
  const [createOrg, { isLoading: creating }] = useCreateOrgMutation();
  const [form, setForm] = useState({ name: "", phone: "", address: "", city: "" });

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      const res = await createOrg({
        name: form.name,
        contact: { phone: form.phone, address: form.address, city: form.city },
      }).unwrap();
      localStorage.setItem("workspaceOrg", String(res.organization._id));
      toast.success("Pharmacy registered. Waiting for approval.");
      navigate("/workspace");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to create your pharmacy");
    }
  };

  return (
    <div className="eh-container eh-page">
      <div className="eh-ws-hero">
        <span className="eh-eyebrow">
          <FaStore className="me-1" /> For pharmacies
        </span>
        <h1>Run your pharmacy on eHealth</h1>
        <p className="eh-muted mb-4" style={{ maxWidth: 640 }}>
          Get your own workspace for inventory, orders and staff. Sell to patients on
          the eHealth storefront. Start with a free 14-day trial, then BDT 1,000/month.
        </p>

        {!userInfo ? (
          <div className="d-flex flex-wrap gap-2">
            <Link to="/register?redirect=/for-pharmacies" className="btn btn-primary btn-lg">
              Create an account
            </Link>
            <Link to="/login?redirect=/for-pharmacies" className="btn btn-light btn-lg">
              Sign in
            </Link>
          </div>
        ) : isLoading ? (
          <Loader text="Checking your workspace..." />
        ) : memberships?.length ? (
          <Link to="/workspace" className="btn btn-primary btn-lg">
            Open my workspace
          </Link>
        ) : (
          <div className="row g-4">
            <div className="col-lg-7">
              <div className="eh-card eh-card-pad">
                <h2 className="eh-card-title mb-3">Register your pharmacy</h2>
                <Form onSubmit={submitHandler}>
                  <Form.Group className="mb-3" controlId="pharmacy-name">
                    <Form.Label>Pharmacy name</Form.Label>
                    <Form.Control
                      type="text"
                      required
                      value={form.name}
                      onChange={set("name")}
                      placeholder="e.g. City Care Pharmacy"
                    />
                  </Form.Group>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <Form.Group controlId="pharmacy-phone">
                        <Form.Label>Phone</Form.Label>
                        <Form.Control type="tel" value={form.phone} onChange={set("phone")} />
                      </Form.Group>
                    </div>
                    <div className="col-md-6">
                      <Form.Group controlId="pharmacy-city">
                        <Form.Label>City</Form.Label>
                        <Form.Control type="text" value={form.city} onChange={set("city")} />
                      </Form.Group>
                    </div>
                  </div>
                  <Form.Group className="mt-3 mb-3" controlId="pharmacy-address">
                    <Form.Label>Address</Form.Label>
                    <Form.Control type="text" value={form.address} onChange={set("address")} />
                  </Form.Group>
                  <Button type="submit" variant="primary" disabled={creating}>
                    {creating ? "Registering..." : "Register pharmacy"}
                  </Button>
                </Form>
              </div>
            </div>
            <div className="col-lg-5">
              <div className="eh-card eh-card-pad h-100">
                <h2 className="eh-card-title mb-3">What you get</h2>
                <ul className="list-unstyled mb-0 eh-ws-list">
                  {[
                    "Your own inventory and orders workspace",
                    "Staff accounts with seat limits",
                    "Storefront listing on eHealth",
                    "AamarPay monthly subscription",
                  ].map((item) => (
                    <li key={item} className="d-flex gap-2">
                      <FaCheckCircle style={{ color: "var(--eh-primary)", marginTop: 4 }} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <Message variant="info" className="mt-3 mb-0">
                  New pharmacies are reviewed by our team before activation.
                </Message>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForPharmacies;
