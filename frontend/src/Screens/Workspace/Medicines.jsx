import { Link, useOutletContext } from "react-router-dom";
import { Button, Table } from "react-bootstrap";
import { FaPills, FaPlus, FaEdit, FaTrash } from "react-icons/fa";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import PageHeader from "../../components/PageHeader";
import Message from "../../components/Message";
import EmptyState from "../../components/EmptyState";
import { TableSkeleton } from "../../components/Loader";
import { formatTaka } from "../../utils/format";
import {
  useGetWorkspaceMedicinesQuery,
  useDeleteWorkspaceMedicineMutation,
} from "../../slices/workspaceApiSlice";

const Medicines = () => {
  const { isExpired } = useOutletContext();
  const { data: meds = [], isLoading, error } = useGetWorkspaceMedicinesQuery();
  const [deleteMedicine, { isLoading: deleting }] = useDeleteWorkspaceMedicineMutation();

  const deleteHandler = async (med) => {
    const confirm = await Swal.fire({
      title: "Delete medicine?",
      text: `${med.name} will be removed from your inventory and the storefront.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#e11d48",
    });
    if (!confirm.isConfirmed) return;
    try {
      await deleteMedicine(med._id).unwrap();
      toast.success("Medicine removed");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to delete medicine");
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Medicines"
        subtitle="Manage the products patients can buy from your pharmacy."
        actions={
          <Link
            to="/workspace/medicines/new"
            className={`btn btn-primary ${isExpired ? "disabled" : ""}`}
            aria-disabled={isExpired}
            onClick={(e) => isExpired && e.preventDefault()}
          >
            <FaPlus className="me-2" /> Add medicine
          </Link>
        }
      />

      {isExpired && (
        <Message variant="warning">
          Your subscription has expired. Renew it from the Billing tab to edit your
          inventory.
        </Message>
      )}

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <Message variant="danger">
          {error?.data?.message || "Unable to load medicines."}
        </Message>
      ) : meds.length === 0 ? (
        <EmptyState
          icon={<FaPills />}
          title="No medicines yet"
          message="Add your first medicine so patients can find it on the storefront."
          action={
            <Link to="/workspace/medicines/new" className="btn btn-primary">
              <FaPlus className="me-2" /> Add medicine
            </Link>
          }
        />
      ) : (
        <div className="eh-table-wrap eh-table-responsive">
          <Table className="eh-table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Category</th>
                <th>Price</th>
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
                        width="40"
                        height="40"
                        style={{ objectFit: "cover", borderRadius: 8 }}
                      />
                      <div>
                        <strong style={{ color: "var(--eh-ink)" }}>{med.name}</strong>
                        <div className="eh-text-xs eh-muted">{med.brand}</div>
                      </div>
                    </div>
                  </td>
                  <td>{med.category}</td>
                  <td className="fw-semibold">{formatTaka(med.price)}</td>
                  <td>
                    <span
                      className={`eh-badge ${
                        med.countInStock > 0 ? "eh-badge-success" : "eh-badge-danger"
                      }`}
                    >
                      {med.countInStock > 0 ? `${med.countInStock} in stock` : "Out of stock"}
                    </span>
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-2">
                      <Link
                        to={`/workspace/medicines/${med._id}/edit`}
                        className="btn btn-light btn-sm"
                        aria-label={`Edit ${med.name}`}
                      >
                        <FaEdit />
                      </Link>
                      <Button
                        type="button"
                        variant="light"
                        size="sm"
                        disabled={deleting || isExpired}
                        onClick={() => deleteHandler(med)}
                        aria-label={`Delete ${med.name}`}
                      >
                        <FaTrash />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </>
  );
};

export default Medicines;
