import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaArrowLeft } from "react-icons/fa";
import { toast } from "react-toastify";
import Loader from "../Loader";
import Message from "../Message";
import ImageUploadField from "./ImageUploadField";
import {
  useGetBloodDetailsQuery,
  useUpdateBloodMutation,
} from "../../slices/bloodsApiSlice";

const GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const EMPTY = {
  name: "",
  image: "",
  group: "A+",
  lastdonate: "",
  age: 25,
  address: "",
  contact: "",
};

const BloodForm = ({ mode = "edit" }) => {
  const { id: bloodId } = useParams();
  const navigate = useNavigate();
  const isCreate = mode === "create";

  const [form, setForm] = useState(EMPTY);
  const { data: blood, isLoading, error } = useGetBloodDetailsQuery(bloodId);
  const [updateBlood, { isLoading: loadingUpdate }] = useUpdateBloodMutation();

  useEffect(() => {
    if (blood) {
      setForm({
        name: blood.name || "",
        image: blood.image || "",
        group: blood.group || "A+",
        lastdonate: blood.lastdonate || "",
        age: blood.age ?? 25,
        address: blood.address || "",
        contact: blood.contact || "",
      });
    }
  }, [blood]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      await updateBlood({ bloodId, ...form, age: Number(form.age) }).unwrap();
      toast.success(isCreate ? "Donor created" : "Donor updated");
      navigate("/admin/bloodlist");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to save donor");
    }
  };

  return (
    <div className="eh-container eh-page">
      <Link to="/admin/bloodlist" className="btn btn-light btn-sm mb-4">
        <FaArrowLeft className="me-2" /> Back to donors
      </Link>
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="eh-card eh-card-pad eh-animate-in">
            <h1 style={{ fontSize: "1.6rem" }}>{isCreate ? "Create donor" : "Edit donor"}</h1>
            <p className="eh-muted mb-4">
              {isCreate ? "Register a new blood donor." : "Update the donor's details below."}
            </p>

            {isLoading ? (
              <Loader text="Loading donor…" />
            ) : error ? (
              <Message variant="danger">{error?.data?.message || "Donor not found."}</Message>
            ) : (
              <Form onSubmit={submitHandler}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <Form.Group controlId="name">
                      <Form.Label>Full name</Form.Label>
                      <Form.Control type="text" placeholder="Donor name" value={form.name} onChange={set("name")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-3">
                    <Form.Group controlId="group">
                      <Form.Label>Blood group</Form.Label>
                      <Form.Select value={form.group} onChange={set("group")} required>
                        {GROUPS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </div>
                  <div className="col-md-3">
                    <Form.Group controlId="age">
                      <Form.Label>Age</Form.Label>
                      <Form.Control type="number" min={16} max={70} value={form.age} onChange={set("age")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-6">
                    <Form.Group controlId="lastdonate">
                      <Form.Label>Last donation</Form.Label>
                      <Form.Control type="text" placeholder="e.g. January" value={form.lastdonate} onChange={set("lastdonate")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-6">
                    <Form.Group controlId="contact">
                      <Form.Label>Contact number</Form.Label>
                      <Form.Control type="tel" placeholder="01XXXXXXXXX" value={form.contact} onChange={set("contact")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-6">
                    <Form.Group controlId="address">
                      <Form.Label>Area / address</Form.Label>
                      <Form.Control type="text" placeholder="e.g. Airport Staff Colony" value={form.address} onChange={set("address")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-6">
                    <ImageUploadField value={form.image} onChange={(v) => setForm((f) => ({ ...f, image: v }))} />
                  </div>
                </div>

                <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
                  <Button type="button" variant="light" onClick={() => navigate("/admin/bloodlist")}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={loadingUpdate}>
                    {loadingUpdate ? "Saving…" : isCreate ? "Create donor" : "Save changes"}
                  </Button>
                </div>
              </Form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BloodForm;
