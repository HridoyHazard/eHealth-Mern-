import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FaSearch, FaTint, FaHandHoldingHeart } from "react-icons/fa";
import Blood from "../../components/Blood";
import { CardSkeleton } from "../../components/Loader";
import Message from "../../components/Message";
import EmptyState from "../../components/EmptyState";
import PageHeader from "../../components/PageHeader";
import SearchBox from "../../components/SearchBox";
import { useGetBloodsQuery } from "../../slices/bloodsApiSlice";

const GROUPS = ["All", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const BloodScreen = () => {
  const navigate = useNavigate();
  const { keyword: urlKeyword } = useParams();
  const [keyword, setKeyword] = useState(urlKeyword || "");
  const [group, setGroup] = useState("All");

  useEffect(() => {
    setKeyword(urlKeyword || "");
  }, [urlKeyword]);

  const { data, isLoading, error } = useGetBloodsQuery({ keyword, group });

  const handleSearch = (kw) => {
    setKeyword(kw);
    navigate(kw ? `/Blood/search/${encodeURIComponent(kw)}` : "/Blood");
  };

  const bloods = data?.bloods || [];

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Blood donation"
        title="Find blood donors"
        subtitle="Search verified donors by blood group, name or area — and request blood in emergencies."
        actions={
          <Link to="/requestblood" className="btn btn-primary">
            <FaHandHoldingHeart className="me-2" /> Request blood
          </Link>
        }
      />

      <div className="eh-filter-bar">
        <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
          <SearchBox
            key={urlKeyword || "all"}
            initialValue={urlKeyword || ""}
            onSubmit={handleSearch}
            placeholder="Search by donor name, group or area…"
          />
        </div>
        <span className="eh-muted eh-text-sm ms-auto">
          {bloods.length} donor{bloods.length === 1 ? "" : "s"} found
        </span>
      </div>

      <div className="eh-chip-row mb-4" role="group" aria-label="Filter by blood group">
        {GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            className={`eh-chip ${group === g ? "active" : ""}`}
            onClick={() => setGroup(g)}
          >
            {g === "All" ? "All groups" : g}
          </button>
        ))}
      </div>

      {isLoading ? (
        <CardSkeleton count={6} />
      ) : error ? (
        <Message variant="danger">{error?.data?.message || "Unable to load donors."}</Message>
      ) : bloods.length === 0 ? (
        <EmptyState
          icon={<FaSearch />}
          title="No donors found"
          message="Try a different blood group or search term, or post a blood request and our team will help you find a donor."
          action={
            <div className="d-flex gap-2 justify-content-center flex-wrap">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => {
                  setGroup("All");
                  handleSearch("");
                }}
              >
                Clear filters
              </button>
              <Link to="/requestblood" className="btn btn-primary">
                <FaTint className="me-2" /> Request blood
              </Link>
            </div>
          }
        />
      ) : (
        <div className="eh-grid eh-grid-blood">
          {bloods.map((blood) => (
            <Blood key={blood._id} blood={blood} />
          ))}
        </div>
      )}
    </div>
  );
};

export default BloodScreen;
