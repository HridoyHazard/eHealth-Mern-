import { Link } from "react-router-dom";
import { Table } from "react-bootstrap";
import { FaTint } from "react-icons/fa";
import PageHeader from "../../components/PageHeader";
import Message from "../../components/Message";
import { TableSkeleton } from "../../components/Loader";
import EmptyState from "../../components/EmptyState";
import StatusBadge from "../../components/StatusBadge";
import { useGetRequestsQuery } from "../../slices/requestbloodSlice";
import { formatDate, shortId } from "../../utils/format";

const RequestBloodListScreen = () => {
  const { data: requests = [], isLoading, error } = useGetRequestsQuery();

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Admin"
        title="Blood requests"
        subtitle="Approve emergency blood requests and share available donor numbers."
      />

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <Message variant="danger">{error?.data?.message || "Unable to load requests."}</Message>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={<FaTint />}
          title="No blood requests yet"
          message="Emergency blood requests submitted by users will appear here."
        />
      ) : (
        <div className="eh-table-wrap eh-table-responsive">
          <Table className="eh-table">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Patient</th>
                <th>Group</th>
                <th>Hospital</th>
                <th>Submitted</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => {
                const item = r.requestItems[0] || {};
                return (
                  <tr key={r._id}>
                    <td>
                      <span className="eh-id">{shortId(r._id)}</span>
                    </td>
                    <td>{item.name || r.user?.name || "—"}</td>
                    <td>
                      <span className="eh-badge eh-badge-danger">{item.group || "—"}</span>
                    </td>
                    <td>{item.hospital || "—"}</td>
                    <td>{formatDate(r.createdAt)}</td>
                    <td>
                      <StatusBadge ok={r.isApproved} okText="Approved" pendingText="Pending" />
                    </td>
                    <td className="text-end">
                      <Link to={`/request/${r._id}`} className="btn btn-light btn-sm">
                        Details
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default RequestBloodListScreen;
