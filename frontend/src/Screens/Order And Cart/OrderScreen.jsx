import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "react-bootstrap";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaClock,
  FaCreditCard,
  FaMapMarkerAlt,
  FaTruck,
  FaBoxOpen,
} from "react-icons/fa";
import { PayPalButtons, usePayPalScriptReducer } from "@paypal/react-paypal-js";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import Message from "../../components/Message";
import Loader from "../../components/Loader";
import {
  useGetOrderDetailsQuery,
  useGetPaypalClientIdQuery,
  usePayOrderMutation,
  useDeliverOrderMutation,
  useMakePaymentMutation,
} from "../../slices/ordersApiSlice";
import { formatDate, formatTaka, shortId } from "../../utils/format";

const StatusPill = ({ ok, okText, pendingText }) => (
  <span className={`eh-badge ${ok ? "eh-badge-success" : "eh-badge-warning"}`}>
    {ok ? <FaCheckCircle /> : <FaClock />}
    {ok ? okText : pendingText}
  </span>
);

const OrderScreen = () => {
  const { id: orderId } = useParams();
  const { data: order, isLoading: loadingOrder, error } = useGetOrderDetailsQuery(orderId);
  const [makePayment, { isLoading: loadingPayment }] = useMakePaymentMutation();
  const [deliverOrder, { isLoading: loadingDeliver }] = useDeliverOrderMutation();
  const [payOrder, { isLoading: loadingPay }] = usePayOrderMutation();
  const { userInfo } = useSelector((state) => state.auth);
  const [{ isPending }, paypalDispatch] = usePayPalScriptReducer();
  const { data: paypal, isLoading: loadingPayPal, error: errorPayPal } = useGetPaypalClientIdQuery();

  useEffect(() => {
    if (!errorPayPal && !loadingPayPal && paypal?.clientId) {
      if (order && !order.isPaid && !window.paypal) {
        paypalDispatch({
          type: "resetOptions",
          value: { "client-id": paypal.clientId, currency: "USD" },
        });
        paypalDispatch({ type: "setLoadingStatus", value: "pending" });
      }
    }
  }, [errorPayPal, loadingPayPal, order, paypal, paypalDispatch]);

  const aamarPayHandler = async () => {
    try {
      const res = await makePayment(orderId).unwrap();
      if (res?.payment_url) {
        window.location.assign(res.payment_url);
      } else {
        toast.error("Payment gateway did not return a payment URL");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Unable to start payment");
    }
  };

  const deliverHandler = async () => {
    try {
      await deliverOrder(orderId).unwrap();
      toast.success("Order marked as delivered");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to update order");
    }
  };

  function onApprove(data, actions) {
    return actions.order.capture().then(async (details) => {
      try {
        await payOrder({ orderId, details }).unwrap();
        toast.success("Payment successful");
      } catch (err) {
        toast.error(err?.data?.message || "Payment recorded but failed to update order");
      }
    });
  }

  const onError = (err) => toast.error(err?.message || "PayPal error");

  function createOrder(data, actions) {
    return actions.order
      .create({
        purchase_units: [{ amount: { value: Number(order.totalPrice).toFixed(2) } }],
      })
      .then((orderID) => orderID);
  }

  if (loadingOrder) return <Loader text="Loading order…" />;

  if (error) {
    return (
      <div className="eh-container eh-page">
        <Message variant="danger">{error?.data?.message || "Order not found."}</Message>
        <Link to="/myprofile" className="btn btn-light">
          <FaArrowLeft className="me-2" /> Back to dashboard
        </Link>
      </div>
    );
  }

  const isPayPal = order.paymentMethod === "PayPal" || order.paymentMethod === "Paypal";
  const canPay = !order.isPaid && !userInfo?.isAdmin;

  return (
    <div className="eh-container eh-page">
      <Link to={userInfo?.isAdmin ? "/admin/orderlist" : "/myprofile"} className="btn btn-light btn-sm mb-4">
        <FaArrowLeft className="me-2" /> Back
      </Link>

      <div className="eh-page-head">
        <div>
          <span className="eh-eyebrow">
            <FaBoxOpen /> Order {shortId(order._id)}
          </span>
          <h1>Order details</h1>
          <p>Placed on {formatDate(order.createdAt)}</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <StatusPill ok={order.isPaid} okText="Paid" pendingText="Payment pending" />
          <StatusPill ok={order.isDelivered} okText="Delivered" pendingText="Not delivered" />
        </div>
      </div>

      <div className="eh-detail-layout">
        <div className="d-flex flex-column gap-4">
          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">
              <FaMapMarkerAlt style={{ color: "var(--eh-primary)" }} /> Shipping
            </h2>
            <p className="mb-1">
              <strong>{order.shippingAddress.name}</strong>
            </p>
            <p className="mb-1 eh-muted">
              {order.shippingAddress.address}, {order.shippingAddress.city} {order.shippingAddress.postalCode}
            </p>
            <p className="mb-1 eh-muted">Contact: {order.shippingAddress.contact}</p>
            {order.user?.email && (
              <p className="mb-0 eh-muted">
                Email: <a href={`mailto:${order.user.email}`}>{order.user.email}</a>
              </p>
            )}
          </div>

          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">
              <FaCreditCard style={{ color: "var(--eh-primary)" }} /> Payment
            </h2>
            <p className="mb-2">
              Method: <strong>{order.paymentMethod}</strong>
            </p>
            {order.isPaid ? (
              <Message variant="success">Paid on {formatDate(order.paidAt)}</Message>
            ) : (
              <Message variant="warning">Payment has not been completed yet.</Message>
            )}
          </div>

          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-2">Items</h2>
            {order.orderItems.map((item, index) => (
              <div key={index} className="eh-line-item">
                <img src={item.image} alt={item.name} />
                <div className="min-w-0">
                  <Link to={`/med/${item.med}`} className="eh-li-name d-block text-truncate">
                    {item.name}
                  </Link>
                  <span className="eh-li-sub">
                    {item.qty} × {formatTaka(item.price)}
                  </span>
                </div>
                <span className="eh-li-price">{formatTaka(item.qty * item.price)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="eh-card eh-card-pad">
          <h2 className="eh-card-title mb-3">Summary</h2>
          <div className="eh-detail-row">
            <span className="label">Items</span>
            <span className="value">{formatTaka(order.itemsPrice)}</span>
          </div>
          <div className="eh-detail-row">
            <span className="label">
              <FaTruck className="me-1" /> Shipping
            </span>
            <span className="value">{formatTaka(order.shippingPrice)}</span>
          </div>
          <div className="eh-detail-row total">
            <span className="label">Total</span>
            <span className="value">{formatTaka(order.totalPrice)}</span>
          </div>

          {canPay && (
            <div className="mt-3">
              {isPayPal ? (
                <>
                  {loadingPayPal && <Loader text="Preparing PayPal…" size="sm" />}
                  {errorPayPal && <Message variant="danger">PayPal is currently unavailable.</Message>}
                  {isPending && <Loader text="Loading PayPal…" size="sm" />}
                  {loadingPay && <Loader text="Confirming payment…" size="sm" />}
                  {paypal?.clientId ? (
                    <PayPalButtons
                      style={{ layout: "vertical", shape: "rect", label: "pay" }}
                      createOrder={createOrder}
                      onApprove={onApprove}
                      onError={onError}
                    />
                  ) : (
                    !loadingPayPal && !errorPayPal && (
                      <Message variant="warning">PayPal is not configured on this server.</Message>
                    )
                  )}
                </>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="w-100"
                  disabled={loadingPayment}
                  onClick={aamarPayHandler}
                >
                  {loadingPayment ? "Redirecting to AamarPay…" : "Pay with AamarPay"}
                </Button>
              )}
            </div>
          )}

          {userInfo?.isAdmin && order.isPaid && !order.isDelivered && (
            <Button
              type="button"
              variant="primary"
              className="w-100 mt-3"
              disabled={loadingDeliver}
              onClick={deliverHandler}
            >
              {loadingDeliver ? "Updating…" : "Mark as delivered"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderScreen;
