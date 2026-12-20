const PageHeader = ({ eyebrow, title, subtitle, actions }) => {
  return (
    <div className="eh-page-head">
      <div>
        {eyebrow && <span className="eh-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
};

export default PageHeader;
