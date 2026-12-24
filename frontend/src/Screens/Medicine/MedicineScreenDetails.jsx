import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import {
  FaArrowLeft,
  FaCartPlus,
  FaMinus,
  FaPlus,
  FaCheckCircle,
  FaTimesCircle,
  FaStar,
} from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import Rating from "../../components/Rating";
import Loader from "../../components/Loader";
import Message from "../../components/Message";
import EmptyState from "../../components/EmptyState";
import { addToCart, clearCartItems } from "../../slices/cartSlice";
import { getCartOrg } from "../../utils/cartUtils";
import {
  useGetMedicineDetailsQuery,
  useCreateReviewMutation,
} from "../../slices/medsApiSlice";
import { formatDate, formatTaka } from "../../utils/format";

const MedicineScreenDetails = () => {
  const { id: medId } = useParams();
  const dispatch = useDispatch();

  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");

  const { data: med, isLoading, error } = useGetMedicineDetailsQuery(medId);
  const [createReview, { isLoading: loadingReview }] = useCreateReviewMutation();
  const { userInfo } = useSelector((state) => state.auth);
  const { cartItems } = useSelector((state) => state.cart);

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      await createReview({ medId, rating, comment }).unwrap();
      setRating(0);
      setComment("");
      toast.success("Thanks for your review!");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to submit review.");
    }
  };

  const addToCartHandler = async () => {
    if (!userInfo) {
      toast.info("Please sign in to add items to your cart");
      return;
    }
    const cartOrg = getCartOrg(cartItems);
    const thisOrgId = med.org?._id || med.org;
    if (cartItems.length > 0 && String(cartOrg?._id || "") !== String(thisOrgId)) {
      const result = await Swal.fire({
        title: "Start a new cart?",
        text: `Your cart has items from ${
          cartOrg?.name || "another pharmacy"
        }. A cart can only hold items from one pharmacy. Replace it with ${
          med.org?.name || "this pharmacy"
        }?`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Replace cart",
        cancelButtonText: "Keep current cart",
      });
      if (!result.isConfirmed) return;
      dispatch(clearCartItems());
    }
    dispatch(addToCart({ ...med, qty }));
    toast.success(`${med.name} added to cart`);
  };

  if (isLoading) return <Loader text="Loading medicine…" />;

  if (error) {
    return (
      <div className="eh-container eh-page">
        <Message variant="danger">{error?.data?.message || "Medicine not found."}</Message>
        <Link to="/Medicine" className="btn btn-light">
          <FaArrowLeft className="me-2" /> Back to medicines
        </Link>
      </div>
    );
  }

  const inStock = med.countInStock > 0;

  return (
    <div className="eh-container eh-page">
      <Link to="/Medicine" className="btn btn-light btn-sm mb-4">
        <FaArrowLeft className="me-2" /> Back to medicines
      </Link>

      <div className="eh-card eh-card-pad mb-4 eh-animate-in">
        <div className="row g-4 align-items-start">
          <div className="col-lg-5">
            <div className="eh-product-media rounded-4 overflow-hidden" style={{ aspectRatio: "4 / 3" }}>
              <img src={med.image} alt={med.name} />
            </div>
          </div>

          <div className="col-lg-7">
            <span className="eh-badge eh-badge-primary mb-2">{med.category}</span>
            <h1 style={{ fontSize: "clamp(1.5rem, 2.6vw, 2rem)", marginBottom: "0.35rem" }}>
              {med.name}
            </h1>
            <p className="eh-muted mb-2">
              by <strong style={{ color: "var(--eh-ink)" }}>{med.brand}</strong>
            </p>
            {med.org?.name && (
              <p className="eh-muted mb-2">
                Sold by{" "}
                <strong style={{ color: "var(--eh-ink)" }}>{med.org.name}</strong>
                {med.org.contact?.city ? ` · ${med.org.contact.city}` : ""}
              </p>
            )}
            <Rating value={med.rating} text={`${med.numReviews} reviews`} />

            <p className="mt-3 mb-4" style={{ color: "var(--eh-body)" }}>
              {med.description}
            </p>

            <div className="d-flex flex-wrap align-items-center gap-3 mb-4">
              <span className="eh-price" style={{ fontSize: "1.7rem" }}>
                {formatTaka(med.price)}
              </span>
              <span className={`eh-badge ${inStock ? "eh-badge-success" : "eh-badge-danger"}`}>
                {inStock ? <FaCheckCircle /> : <FaTimesCircle />}
                {inStock ? `${med.countInStock} in stock` : "Out of stock"}
              </span>
            </div>

            {inStock && (
              <div className="d-flex flex-wrap align-items-center gap-3">
                <div className="eh-qty" role="group" aria-label="Quantity">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    disabled={qty <= 1}
                    aria-label="Decrease quantity"
                  >
                    <FaMinus size={11} />
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(med.countInStock, q + 1))}
                    disabled={qty >= med.countInStock}
                    aria-label="Increase quantity"
                  >
                    <FaPlus size={11} />
                  </button>
                </div>
                <Button variant="primary" size="lg" onClick={addToCartHandler}>
                  <FaCartPlus className="me-2" /> Add to cart
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">
              <FaStar style={{ color: "#f59e0b" }} /> Customer reviews
            </h2>
            {med.reviews.length === 0 ? (
              <EmptyState
                icon={<FaStar />}
                title="No reviews yet"
                message="Be the first to share your experience with this medicine."
              />
            ) : (
              <div>
                {med.reviews.map((review) => (
                  <div key={review._id} className="eh-review-item">
                    <div className="eh-review-head">
                      <span className="eh-avatar">{review.name?.[0]?.toUpperCase()}</span>
                      <strong>{review.name}</strong>
                      <Rating value={review.rating} />
                      <span className="eh-review-date">{formatDate(review.createdAt)}</span>
                    </div>
                    <p className="mb-0">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">Write a review</h2>
            {userInfo ? (
              <Form onSubmit={submitHandler}>
                <Form.Group className="mb-3" controlId="rating">
                  <Form.Label>Your rating</Form.Label>
                  <Form.Select
                    required
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                  >
                    <option value={0}>Select a rating…</option>
                    <option value="5">5 — Excellent</option>
                    <option value="4">4 — Very good</option>
                    <option value="3">3 — Good</option>
                    <option value="2">2 — Fair</option>
                    <option value="1">1 — Poor</option>
                  </Form.Select>
                </Form.Group>
                <Form.Group className="mb-3" controlId="comment">
                  <Form.Label>Your comment</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Tell others what you think…"
                  />
                </Form.Group>
                <Button type="submit" variant="primary" disabled={loadingReview}>
                  {loadingReview ? "Submitting…" : "Submit review"}
                </Button>
              </Form>
            ) : (
              <Message variant="info">
                Please <Link to={`/login?redirect=/med/${medId}`}>sign in</Link> to write a review.
              </Message>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MedicineScreenDetails;
