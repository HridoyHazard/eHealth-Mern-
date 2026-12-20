import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaArrowLeft } from "react-icons/fa";
import { toast } from "react-toastify";
import Loader from "../Loader";
import Message from "../Message";
import ImageUploadField from "./ImageUploadField";
import {
  useGetMedicineDetailsQuery,
  useUpdateMedicineMutation,
} from "../../slices/medsApiSlice";

const EMPTY = {
  name: "",
  price: 0,
  image: "",
  brand: "",
  category: "",
  countInStock: 0,
  description: "",
};

const MedicineForm = ({ mode = "edit" }) => {
  const { id: medId } = useParams();
  const navigate = useNavigate();
  const isCreate = mode === "create";

  const [form, setForm] = useState(EMPTY);
  const { data: med, isLoading, error } = useGetMedicineDetailsQuery(medId);
  const [updateMedicine, { isLoading: loadingUpdate }] = useUpdateMedicineMutation();

  useEffect(() => {
    if (med) {
      setForm({
        name: med.name || "",
        price: med.price ?? 0,
        image: med.image || "",
        brand: med.brand || "",
        category: med.category || "",
        countInStock: med.countInStock ?? 0,
        description: med.description || "",
      });
    }
  }, [med]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      await updateMedicine({
        medId,
        ...form,
        price: Number(form.price),
        countInStock: Number(form.countInStock),
      }).unwrap();
      toast.success(isCreate ? "Medicine created" : "Medicine updated");
      navigate("/admin/medicinelist");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to save medicine");
    }
  };

  return (
    <div className="eh-container eh-page">
      <Link to="/admin/medicinelist" className="btn btn-light btn-sm mb-4">
        <FaArrowLeft className="me-2" /> Back to medicines
      </Link>
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="eh-card eh-card-pad eh-animate-in">
            <h1 style={{ fontSize: "1.6rem" }}>{isCreate ? "Create medicine" : "Edit medicine"}</h1>
            <p className="eh-muted mb-4">
              {isCreate
                ? "Fill in the details for the new medicine and save."
                : "Update the details below and save your changes."}
            </p>

            {isLoading ? (
              <Loader text="Loading medicine…" />
            ) : error ? (
              <Message variant="danger">{error?.data?.message || "Medicine not found."}</Message>
            ) : (
              <Form onSubmit={submitHandler}>
                <div className="row g-3">
                  <div className="col-md-8">
                    <Form.Group controlId="name">
                      <Form.Label>Name</Form.Label>
                      <Form.Control type="text" placeholder="Enter medicine name" value={form.name} onChange={set("name")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-4">
                    <Form.Group controlId="price">
                      <Form.Label>Price (৳)</Form.Label>
                      <Form.Control type="number" min={0} step="0.01" placeholder="0" value={form.price} onChange={set("price")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-6">
                    <Form.Group controlId="brand">
                      <Form.Label>Brand</Form.Label>
                      <Form.Control type="text" placeholder="Manufacturer" value={form.brand} onChange={set("brand")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-6">
                    <Form.Group controlId="category">
                      <Form.Label>Category</Form.Label>
                      <Form.Control type="text" placeholder="e.g. Pain, Antibiotic" value={form.category} onChange={set("category")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-4">
                    <Form.Group controlId="countInStock">
                      <Form.Label>Stock quantity</Form.Label>
                      <Form.Control type="number" min={0} placeholder="0" value={form.countInStock} onChange={set("countInStock")} required />
                    </Form.Group>
                  </div>
                  <div className="col-md-8">
                    <ImageUploadField value={form.image} onChange={(v) => setForm((f) => ({ ...f, image: v }))} />
                  </div>
                  <div className="col-12">
                    <Form.Group controlId="description">
                      <Form.Label>Description</Form.Label>
                      <Form.Control as="textarea" rows={4} placeholder="Describe the medicine and its uses" value={form.description} onChange={set("description")} required />
                    </Form.Group>
                  </div>
                </div>

                <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
                  <Button type="button" variant="light" onClick={() => navigate("/admin/medicinelist")}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={loadingUpdate}>
                    {loadingUpdate ? "Saving…" : isCreate ? "Create medicine" : "Save changes"}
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

export default MedicineForm;
