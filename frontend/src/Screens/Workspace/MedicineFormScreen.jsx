import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button, Form } from "react-bootstrap";
import { FaArrowLeft } from "react-icons/fa";
import { toast } from "react-toastify";
import Loader from "../../components/Loader";
import Message from "../../components/Message";
import ImageUploadField from "../../components/admin/ImageUploadField";
import {
  useGetWorkspaceMedicineDetailsQuery,
  useCreateWorkspaceMedicineMutation,
  useUpdateWorkspaceMedicineMutation,
} from "../../slices/workspaceApiSlice";

const EMPTY = {
  name: "",
  price: 0,
  image: "",
  brand: "",
  category: "",
  countInStock: 0,
  description: "",
};

const MedicineFormScreen = () => {
  const { id: medId } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(medId);
  const [form, setForm] = useState(EMPTY);

  const { data: med, isLoading, error } = useGetWorkspaceMedicineDetailsQuery(medId, {
    skip: !isEdit,
  });
  const [createMedicine, { isLoading: savingCreate }] = useCreateWorkspaceMedicineMutation();
  const [updateMedicine, { isLoading: savingEdit }] = useUpdateWorkspaceMedicineMutation();
  const saving = savingCreate || savingEdit;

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
    const payload = {
      ...form,
      price: Number(form.price),
      countInStock: Number(form.countInStock),
    };
    try {
      if (isEdit) {
        await updateMedicine({ medId, ...payload }).unwrap();
        toast.success("Medicine updated");
      } else {
        await createMedicine(payload).unwrap();
        toast.success("Medicine created");
      }
      navigate("/workspace/medicines");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to save medicine");
    }
  };

  return (
    <>
      <Link to="/workspace/medicines" className="btn btn-light btn-sm mb-3">
        <FaArrowLeft className="me-2" /> Back to medicines
      </Link>
      <div className="eh-card eh-card-pad" style={{ maxWidth: 820 }}>
        <h2 className="eh-card-title mb-1">{isEdit ? "Edit medicine" : "Add medicine"}</h2>
        <p className="eh-muted mb-4">
          {isEdit
            ? "Update the product details and save your changes."
            : "Fill in the details for the new medicine."}
        </p>

        {isEdit && isLoading ? (
          <Loader text="Loading medicine..." />
        ) : isEdit && error ? (
          <Message variant="danger">
            {error?.data?.message || "Medicine not found."}
          </Message>
        ) : (
          <Form onSubmit={submitHandler}>
            <div className="row g-3">
              <div className="col-md-8">
                <Form.Group controlId="ws-med-name">
                  <Form.Label>Name</Form.Label>
                  <Form.Control type="text" required value={form.name} onChange={set("name")} />
                </Form.Group>
              </div>
              <div className="col-md-4">
                <Form.Group controlId="ws-med-price">
                  <Form.Label>Price (Tk)</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={form.price}
                    onChange={set("price")}
                  />
                </Form.Group>
              </div>
              <div className="col-md-6">
                <Form.Group controlId="ws-med-brand">
                  <Form.Label>Brand</Form.Label>
                  <Form.Control type="text" required value={form.brand} onChange={set("brand")} />
                </Form.Group>
              </div>
              <div className="col-md-6">
                <Form.Group controlId="ws-med-category">
                  <Form.Label>Category</Form.Label>
                  <Form.Control type="text" required value={form.category} onChange={set("category")} />
                </Form.Group>
              </div>
              <div className="col-md-4">
                <Form.Group controlId="ws-med-stock">
                  <Form.Label>Stock quantity</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    required
                    value={form.countInStock}
                    onChange={set("countInStock")}
                  />
                </Form.Group>
              </div>
              <div className="col-md-8">
                <ImageUploadField
                  value={form.image}
                  onChange={(v) => setForm((f) => ({ ...f, image: v }))}
                />
              </div>
              <div className="col-12">
                <Form.Group controlId="ws-med-description">
                  <Form.Label>Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    required
                    value={form.description}
                    onChange={set("description")}
                  />
                </Form.Group>
              </div>
            </div>
            <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
              <Button type="button" variant="light" onClick={() => navigate("/workspace/medicines")}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Saving..." : isEdit ? "Save changes" : "Create medicine"}
              </Button>
            </div>
          </Form>
        )}
      </div>
    </>
  );
};

export default MedicineFormScreen;
