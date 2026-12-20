import { useState } from "react";
import { Form } from "react-bootstrap";
import { FaSearch, FaTimes } from "react-icons/fa";

/**
 * Controlled search input. Calls onSubmit(keyword) when the user submits
 * or clears the field.
 */
const SearchBox = ({ initialValue = "", onSubmit, placeholder = "Search…" }) => {
  const [keyword, setKeyword] = useState(initialValue);

  const submitHandler = (e) => {
    e.preventDefault();
    onSubmit?.(keyword.trim());
  };

  const clear = () => {
    setKeyword("");
    onSubmit?.("");
  };

  return (
    <Form onSubmit={submitHandler} className="eh-input-icon position-relative" role="search">
      <FaSearch />
      <Form.Control
        type="search"
        name="q"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        style={{ paddingRight: keyword ? "2.5rem" : undefined }}
      />
      {keyword && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="btn btn-link p-0 position-absolute"
          style={{ right: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--eh-muted)" }}
        >
          <FaTimes />
        </button>
      )}
    </Form>
  );
};

export default SearchBox;
