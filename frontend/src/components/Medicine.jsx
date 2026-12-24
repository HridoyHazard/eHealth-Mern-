import { Link } from "react-router-dom";
import Rating from "./Rating";
import { formatTaka } from "../utils/format";

const Medicine = ({ med }) => {
  const inStock = med.countInStock > 0;
  return (
    <Link to={`/med/${med._id}`} className="eh-product-card text-decoration-none">
      <div className="eh-product-media">
        <img src={med.image} alt={med.name} loading="lazy" />
      </div>
      <div className="eh-product-body">
        <span className="eh-product-brand">{med.brand}</span>
        {med.org?.name && (
          <span className="eh-text-xs eh-muted d-block">{med.org.name}</span>
        )}
        <h3>{med.name}</h3>
        <Rating value={med.rating} text={`${med.numReviews} reviews`} />
        <div className="eh-product-foot">
          <span className="eh-price">{formatTaka(med.price)}</span>
          <span className={`eh-badge ${inStock ? "eh-badge-success" : "eh-badge-danger"}`}>
            {inStock ? "In stock" : "Out of stock"}
          </span>
        </div>
      </div>
    </Link>
  );
};

export default Medicine;
