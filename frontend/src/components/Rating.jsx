import { FaStar, FaStarHalfAlt, FaRegStar } from "react-icons/fa";

const Rating = ({ value = 0, text }) => {
  const stars = [1, 2, 3, 4, 5].map((i) => {
    if (value >= i) return <FaStar key={i} />;
    if (value >= i - 0.5) return <FaStarHalfAlt key={i} />;
    return <FaRegStar key={i} />;
  });

  return (
    <div className="rating" aria-label={`Rated ${Number(value).toFixed(1)} out of 5`}>
      <span className="eh-stars">{stars}</span>
      {text && <span className="rating-text">{text}</span>}
    </div>
  );
};

export default Rating;
