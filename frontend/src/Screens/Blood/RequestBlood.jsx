import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaHandHoldingHeart, FaArrowLeft } from "react-icons/fa";
import { toast } from "react-toastify";
import { useCreateRequestMutation } from "../../slices/requestbloodSlice";
import images1 from "../../images/BloodDonation/bloodrequest.jpeg";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const EMPTY_FORM = {
  name: "",
  age: "",
  date: "",
  group: "",
  contact: "",
  unit: "",
  hospital: "",
};

const RequestBlood = () => {
  const navigate = useNavigate();
  const [createRequest, { isLoading }] = useCreateRequestMutation();
  const [form, setForm] = useState(EMPTY_FORM);
  const today = new Date().toISOString().split("T")[0];

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submitHandler = async (e) => {
    e.preventDefault();
    if (Object.values(form).some((v) => !String(v).trim())) {
      toast.warning("Please fill in all the fields");
      return;
    }
    try {
      const res = await createRequest({
        requestItems: [{ ...form, unit: Number(form.unit) }],
      }).unwrap();
      setForm(EMPTY_FORM);
      toast.success("Blood request submitted");
      navigate(`/request/${res._id}`);
    } catch (err) {
      toast.error(err?.data?.message || "Unable to submit blood request.");
    }
  };

  return (
    <div className="eh-container eh-page">
      <Link to="/Blood" className="btn btn-light btn-sm mb-4">
        <FaArrowLeft className="me-2" /> Back to donors
      </Link>

      <div className="eh-card overflow-hidden eh-animate-in">
        <div className="row g-0">
          <div className="col-lg-5 d-none d-lg-block" style={{ background: "#fff1f2" }}>
            <img
              src={images1}
              alt="Blood donation"
              style={{ width: "100%", height: "100%", objectFit: "cover", minHeight: 520 }}
            />
          </div>
          <div className="col-lg-7">
            <div className="eh-card-pad" style={{ padding: "2.25rem" }}>
              <span className="eh-eyebrow">
                <FaHandHoldingHeart /> Emergency support
              </span>
              <h1 style={{ fontSize: "clamp(1.5rem, 2.6vw, 2rem)" }}>Request blood</h1>
              <p className="eh-muted mb-4">
                Tell us what you need. Our team will find an available donor
                and share their contact number with you.
              </p>

              <Form onSubmit={submitHandler}>
                <div className="row g-3">
                  <div className="col-md-7">
                    <Form.Group className="mb-0">
                      <Form.Label>Patient full name</Form.Label>
                      <Form.Control
                        type="text"
                        value={form.name}
                        onChange={set("name")}
                        placeholder="e.g. Rahim Uddin"
                        required
                      />
                    </Form.Group>
                  </div>
                  <div className="col-md-5">
                    <Form.Label>Patient age</Form.Label>
                    <Form.Control
                      type="number"
                      min={0}
                      max={120}
                      value={form.age}
                      onChange={set("age")}
                      placeholder="Age"
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <Form.Label>Required date</Form.Label>
                    <Form.Control type="date" min={today} value={form.date} onChange={set("date")} required />
                  </div>
                  <div className="col-md-6">
                    <Form.Label>Blood group</Form.Label>
                    <Form.Select value={form.group} onChange={set("group")} required>
                      <option value="">Select blood group</option>
                      {BLOOD_GROUPS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </Form.Select>
                  </div>
                  <div className="col-md-6">
                    <Form.Label>Contact number</Form.Label>
                    <Form.Control
                      type="tel"
                      value={form.contact}
                      onChange={set("contact")}
                      placeholder="01XXXXXXXXX"
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <Form.Label>Units needed</Form.Label>
                    <Form.Control
                      type="number"
                      min={1}
                      max={20}
                      value={form.unit}
                      onChange={set("unit")}
                      placeholder="e.g. 2"
                      required
                    />
                  </div>
                  <div className="col-12">
                    <Form.Label>Hospital name</Form.Label>
                    <Form.Control
                      type="text"
                      value={form.hospital}
                      onChange={set("hospital")}
                      placeholder="e.g. Mount Adora Hospital"
                      required
                    />
                  </div>
                </div>

                <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
                  <Button type="button" variant="light" onClick={() => setForm(EMPTY_FORM)} disabled={isLoading}>
                    Reset
                  </Button>
                  <Button type="submit" variant="primary" disabled={isLoading}>
                    {isLoading ? "Submitting…" : "Submit request"}
                  </Button>
                </div>
              </Form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RequestBlood;
