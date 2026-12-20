import { Link } from "react-router-dom";
import { Table } from "react-bootstrap";
import { FaBoxOpen } from "react-icons/fa";
import PageHeader from "../../components/PageHeader";
import Message from "../../components/Message";
import { TableSkeleton } from "../../components/Loader";
import EmptyState from "../../components/EmptyState";
import StatusBadge from "../../components/StatusBadge";
import { useGetOrdersQuery } from "../../slices/ordersApiSlice";
import { formatDate, formatTaka, shortId } from "../../utils/format";

const OrderListScreen = () => {
  const { data: orders = [], isLoading, error } = useGetOrdersQuery();

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Admin"
        title="Orders"
        subtitle="Track payments and deliveries for every medicine order."
      />

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <Message variant="danger">{error?.data?.message || "Unable to load orders."}</Message>
      ) : orders.length === 0 ? (
        <EmptyState icon={<FaBoxOpen />} title="No orders yet" message="Orders placed by customers will appear here." />
      ) : (
        <div className="eh-table-wrap eh-table-responsive">
          <Table className="eh-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Delivery</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td>
                    <span className="eh-id">{shortId(order._id)}</span>
                  </td>
                  <td>{order.user?.name || "—"}</td>
                  <td>{formatDate(order.createdAt)}</td>
                  <td className="fw-semibold">{formatTaka(order.totalPrice)}</td>
                  <td>
                    <StatusBadge ok={order.isPaid} okText="Paid" pendingText="Unpaid" />
                  </td>
                  <td>
                    <StatusBadge ok={order.isDelivered} okText="Delivered" pendingText="Processing" />
                  </td>
                  <td className="text-end">
                    <Link to={`/order/${order._id}`} className="btn btn-light btn-sm">
                      Details
                    </Link>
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

export default OrderListScreen;
