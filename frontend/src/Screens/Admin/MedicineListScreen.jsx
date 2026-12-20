import { Link, useNavigate } from "react-router-dom";
import { Table, Button } from "react-bootstrap";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import PageHeader from "../../components/PageHeader";
import Message from "../../components/Message";
import { TableSkeleton } from "../../components/Loader";
import EmptyState from "../../components/EmptyState";
import {
  useGetMedicinesQuery,
  useCreateMedicineMutation,
  useDeleteMedicineMutation,
} from "../../slices/medsApiSlice";
import { formatTaka } from "../../utils/format";

const confirmDialog = (title, text = "This action cannot be undone.") =>
  Swal.fire({
    title,
    text,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#e11d48",
    cancelButtonColor: "#64748b",
    confirmButtonText: "Yes, delete it",
  });

const MedicineListScreen = () => {
  const navigate = useNavigate();
  const { data: meds = [], isLoading, error } = useGetMedicinesQuery();
  const [createMedicine, { isLoading: loadingCreate }] = useCreateMedicineMutation();
  const [deleteMedicine] = useDeleteMedicineMutation();

  const deleteHandler = async (id) => {
    const result = await confirmDialog("Delete this medicine?");
    if (!result.isConfirmed) return;
    try {
      await deleteMedicine(id).unwrap();
      toast.success("Medicine deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to delete medicine");
    }
  };

  const createHandler = async () => {
    try {
      const medicine = await createMedicine().unwrap();
      navigate(`/admin/med/${medicine._id}/create`);
    } catch (err) {
      toast.error(err?.data?.message || "Unable to create medicine");
    }
  };

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Admin"
        title="Medicines"
        subtitle="Add, update and remove medicines from the pharmacy catalog."
        actions={
          <Button variant="primary" onClick={createHandler} disabled={loadingCreate}>
            <FaPlus className="me-2" /> {loadingCreate ? "Creating…" : "Add medicine"}
          </Button>
        }
      />

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <Message variant="danger">{error?.data?.message || "Unable to load medicines."}</Message>
      ) : meds.length === 0 ? (
        <EmptyState
          title="No medicines yet"
          message="Add your first medicine to get started."
          action={
            <Button variant="primary" onClick={createHandler}>
              <FaPlus className="me-2" /> Add medicine
            </Button>
          }
        />
      ) : (
        <div className="eh-table-wrap eh-table-responsive">
          <Table className="eh-table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Price</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Stock</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {meds.map((med) => (
                <tr key={med._id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <img
                        src={med.image}
                        alt=""
                        style={{ width: 40, height: 40, borderRadius: 8, objectFit: "cover", background: "#f1f5f9" }}
                      />
                      <Link to={`/med/${med._id}`} className="fw-semibold">
                        {med.name}
                      </Link>
                    </div>
                  </td>
                  <td className="fw-semibold">{formatTaka(med.price)}</td>
                  <td>{med.category}</td>
                  <td>{med.brand}</td>
                  <td>
                    <span className={`eh-badge ${med.countInStock > 0 ? "eh-badge-success" : "eh-badge-danger"}`}>
                      {med.countInStock}
                    </span>
                  </td>
                  <td className="text-end">
                    <span className="eh-actions">
                      <Link to={`/admin/med/${med._id}/edit`} className="btn btn-light btn-sm" aria-label={`Edit ${med.name}`}>
                        <FaEdit />
                      </Link>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => deleteHandler(med._id)}
                        aria-label={`Delete ${med.name}`}
                      >
                        <FaTrash />
                      </Button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default MedicineListScreen;
