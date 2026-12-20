import { useMemo, useState } from "react";
import { Form } from "react-bootstrap";
import { FaSearch } from "react-icons/fa";
import Medicine from "../../components/Medicine";
import { CardSkeleton } from "../../components/Loader";
import Message from "../../components/Message";
import EmptyState from "../../components/EmptyState";
import PageHeader from "../../components/PageHeader";
import SearchBox from "../../components/SearchBox";
import { useGetMedicinesQuery } from "../../slices/medsApiSlice";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "priceAsc", label: "Price: low to high" },
  { value: "priceDesc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

const MedicineScreen = () => {
  const { data: meds, isLoading, error } = useGetMedicinesQuery();
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("newest");

  const categories = useMemo(() => {
    const set = new Set((meds || []).map((m) => m.category).filter(Boolean));
    return ["All", ...Array.from(set).sort()];
  }, [meds]);

  const filtered = useMemo(() => {
    let list = [...(meds || [])];
    const kw = keyword.trim().toLowerCase();
    if (kw) {
      list = list.filter((m) =>
        [m.name, m.brand, m.category].some((v) => String(v || "").toLowerCase().includes(kw))
      );
    }
    if (category !== "All") list = list.filter((m) => m.category === category);
    switch (sort) {
      case "priceAsc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "priceDesc":
        list.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        list.sort((a, b) => b.rating - a.rating);
        break;
      default:
        list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return list;
  }, [meds, keyword, category, sort]);

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Online pharmacy"
        title="Medicines"
        subtitle="Genuine medicines from trusted brands, delivered to your door."
      />

      {isLoading ? (
        <CardSkeleton count={8} />
      ) : error ? (
        <Message variant="danger">{error?.data?.message || "Unable to load medicines."}</Message>
      ) : (
        <>
          <div className="eh-filter-bar">
            <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
              <SearchBox
                initialValue={keyword}
                onChange={setKeyword}
                onSubmit={setKeyword}
                placeholder="Search by name, brand or category…"
              />
            </div>
            <Form.Select
              aria-label="Sort medicines"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              style={{ maxWidth: 210 }}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Form.Select>
            <span className="eh-muted eh-text-sm ms-auto">
              {filtered.length} of {meds?.length || 0} medicines
            </span>
          </div>

          <div className="eh-chip-row mb-4">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                className={`eh-chip ${category === c ? "active" : ""}`}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<FaSearch />}
              title="No medicines found"
              message="Try a different search term or clear the filters."
              action={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setKeyword("");
                    setCategory("All");
                  }}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <div className="eh-grid eh-grid-meds">
              {filtered.map((med) => (
                <Medicine key={med._id} med={med} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MedicineScreen;
