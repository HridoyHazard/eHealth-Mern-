import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaArrowLeft } from "react-icons/fa";
import { toast } from "react-toastify";
import Loader from "../Loader";
import Message from "../Message";
import ImageUploadField from "./ImageUploadField";
import {
  useGetDoctorDetailsQuery,
  useUpdateDoctorMutation,
} from "../../slices/doctorsApiSlice";

const EMPTY = {
  name: "",
  image: "",
  degree: "",
  specialist: "",
  chamber: "",
  tag: "mount",
  available: "",
};

const DoctorForm = ({ mode = "edit" }) => {
  const { id: doctorId } = useParams();
  const navigate = useNavigate();
  const isCreate = mode === "create";

  const [form, setForm] = useState(EMPTY);
  const { data: doctor, isLoading, error } = useGetDoctorDetailsQuery(doctorId);
  const [updateDoctor, { isLoading: loadingUpdate }] = useUpdateDoctorMutation();

  useEffect(() => {
    if (doctor) {
      setForm({
        name: doctor.name || "",
        image: doctor.image || "",
        degree: doctor.degree || "",
        specialist: doctor.specialist || "",
        chamber: doctor.chamber || "",
        tag: doctor.tag || "mount",
        available: doctor.available || "",
      });
    }
  }, [doctor]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      await updateDoctor({ doctorId, ...form }).unwrap();
      toast.success(isCreate ? "Doctor created" : "Doctor updated");
      navigate("/admin/doctorlist");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to save doctor");
    }
  };

  return (
    <div className="eh-container eh-page">
      <Link to="/admin/doctorlist" className="btn btn-light btn-sm mb-4">
        <FaArrowLeft className="me-2" /> Back to doctors
      </Link>
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="eh-card eh-card-pad eh-animate-in">
            <h1 style={{ fontSize: "1.6rem" }}>{isCreate ? "Create doctor" : "Edit doctor"}</h1>
            <p className="eh-muted mb-4">
              {isCreate ? "Add a new doctor to the directory." : "Update the doctor's profile below."}
            </p>

            {isLoading ? (
              <Loader text="Loading doctor…" />
            ) : error ? (
              <Message variant="danger">{error?.data?.message || "Doctor not found."}</Message>
            ) : (
              <Form onSubmit={submitHandler}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <Form.Group controlId="name">
                      <Form.Label>Full name</Form.Label>
                      <Form.Control type="text" placeholder="Dr. ..." value={form.name} onChange={set("name")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-6">
                    <Form.Group controlId="specialist">
                      <Form.Label>Specialty</Form.Label>
                      <Form.Control type="text" placeholder="e.g. Cardiology" value={form.specialist} onChange={set("specialist")} required />
                    </Form.Group>
                  </div>
                  <div className="col-12">
                    <Form.Group controlId="degree">
                      <Form.Label>Degrees</Form.Label>
                      <Form.Control type="text" placeholder="e.g. MBBS, FCPS" value={form.degree} onChange={set("degree")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-6">
                    <Form.Group controlId="chamber">
                      <Form.Label>Chamber / hospital</Form.Label>
                      <Form.Control type="text" placeholder="e.g. Mount Adora Hospital" value={form.chamber} onChange={set("chamber")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-6">
                    <Form.Group controlId="available">
                      <Form.Label>Schedule</Form.Label>
                      <Form.Control type="text" placeholder="e.g. 5pm-9pm" value={form.available} onChange={set("available")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-6">
                    <Form.Group controlId="tag">
                      <Form.Label>Map location</Form.Label>
                      <Form.Select value={form.tag} onChange={set("tag")}>
                        <option value="mount">Mount Adora Hospital</option>
                        <option value="medinova">Medinova Medical Services</option>
                        <option value="alharamain">Al Haramain Hospital</option>
                        <option value="popular">Popular Medical Center</option>
                        <option value="njl">Hearing Centre NJL</option>
                        <option value="">No map</option>
                      </Form.Select>
                    </Form.Group>
                  </div>
                  <div className="col-md-6">
                    <ImageUploadField value={form.image} onChange={(v) => setForm((f) => ({ ...f, image: v }))} />
                  </div>
                </div>

                <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
                  <Button type="button" variant="light" onClick={() => navigate("/admin/doctorlist")}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={loadingUpdate}>
                    {loadingUpdate ? "Saving…" : isCreate ? "Create doctor" : "Save changes"}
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

export default DoctorForm;
