const Loader = ({ text = "Loading…", size = "md" }) => {
  return (
    <div
      className={`eh-loader ${size === "sm" ? "eh-loader-sm" : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className="eh-spinner" aria-hidden="true" />
      {text && <span>{text}</span>}
    </div>
  );
};

export const CardSkeleton = ({ count = 4 }) => (
  <div className="eh-grid eh-grid-meds" aria-hidden="true">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i}>
        <div className="eh-skeleton eh-skeleton-card" />
      </div>
    ))}
  </div>
);

export const TableSkeleton = ({ rows = 5 }) => (
  <div className="eh-card eh-card-pad" aria-hidden="true">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="d-flex gap-3 align-items-center mb-3">
        <div className="eh-skeleton" style={{ width: 48, height: 48 }} />
        <div className="flex-grow-1">
          <div className="eh-skeleton mb-2" style={{ height: 14, width: "40%" }} />
          <div className="eh-skeleton" style={{ height: 12, width: "65%" }} />
        </div>
      </div>
    ))}
  </div>
);

export default Loader;
