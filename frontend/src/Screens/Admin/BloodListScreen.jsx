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
  useGetBloodsQuery,
  useCreateBloodMutation,
  useDeleteBloodMutation,
} from "../../slices/bloodsApiSlice";

const BloodListScreen = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useGetBloodsQuery();
  const bloods = data?.bloods || [];
  const [createBlood, { isLoading: loadingCreate }] = useCreateBloodMutation();
  const [deleteBlood] = useDeleteBloodMutation();

  const createHandler = async () => {
    try {
      const blood = await createBlood().unwrap();
      navigate(`/admin/blood/${blood._id}/create`);
    } catch (err) {
      toast.error(err?.data?.message || "Unable to create donor");
    }
  };

  const deleteHandler = async (id) => {
    const result = await Swal.fire({
      title: "Delete this donor?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, delete it",
    });
    if (!result.isConfirmed) return;
    try {
      await deleteBlood(id).unwrap();
      toast.success("Donor deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to delete donor");
    }
  };

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Admin"
        title="Blood donors"
        subtitle="Manage the donor registry shown to patients searching for blood."
        actions={
          <Button variant="primary" onClick={createHandler} disabled={loadingCreate}>
            <FaPlus className="me-2" /> {loadingCreate ? "Creating…" : "Add donor"}
          </Button>
        }
      />

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <Message variant="danger">{error?.data?.message || "Unable to load donors."}</Message>
      ) : bloods.length === 0 ? (
        <EmptyState title="No donors yet" message="Register the first blood donor." />
      ) : (
        <div className="eh-table-wrap eh-table-responsive">
          <Table className="eh-table">
            <thead>
              <tr>
                <th>Donor</th>
                <th>Group</th>
                <th>Age</th>
                <th>Area</th>
                <th>Contact</th>
                <th>Last donated</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {bloods.map((blood) => (
                <tr key={blood._id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <img
                        src={blood.image}
                        alt=""
                        style={{ width: 40, height: 40, borderRadius: 8, objectFit: "cover", background: "#f1f5f9" }}
                      />
                      <Link to={`/blood/${blood._id}`} className="fw-semibold">
                        {blood.name}
                      </Link>
                    </div>
                  </td>
                  <td>
                    <span className="eh-badge eh-badge-danger">{blood.group}</span>
                  </td>
                  <td>{blood.age}</td>
                  <td>{blood.address}</td>
                  <td>{blood.contact}</td>
                  <td>{blood.lastdonate}</td>
                  <td className="text-end">
                    <span className="eh-actions">
                      <Link to={`/admin/blood/${blood._id}/edit`} className="btn btn-light btn-sm" aria-label={`Edit ${blood.name}`}>
                        <FaEdit />
                      </Link>
                      <Button variant="danger" size="sm" onClick={() => deleteHandler(blood._id)} aria-label={`Delete ${blood.name}`}>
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

export default BloodListScreen;
