import { useMemo, useState } from "react";
import { FaSearch } from "react-icons/fa";
import Doctor from "../../components/Doctor";
import { CardSkeleton } from "../../components/Loader";
import Message from "../../components/Message";
import EmptyState from "../../components/EmptyState";
import PageHeader from "../../components/PageHeader";
import SearchBox from "../../components/SearchBox";
import { useGetDoctorsQuery } from "../../slices/doctorsApiSlice";

const DoctorScreen = () => {
  const { data: doctors, isLoading, error } = useGetDoctorsQuery();
  const [keyword, setKeyword] = useState("");
  const [specialist, setSpecialist] = useState("All");

  const specialists = useMemo(() => {
    const set = new Set((doctors || []).map((d) => d.specialist?.trim()).filter(Boolean));
    return ["All", ...Array.from(set).sort()];
  }, [doctors]);

  const filtered = useMemo(() => {
    let list = [...(doctors || [])];
    const kw = keyword.trim().toLowerCase();
    if (kw) {
      list = list.filter((d) =>
        [d.name, d.specialist, d.chamber, d.degree].some((v) =>
          String(v || "").toLowerCase().includes(kw)
        )
      );
    }
    if (specialist !== "All") list = list.filter((d) => d.specialist?.trim() === specialist);
    return list;
  }, [doctors, keyword, specialist]);

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Expert care"
        title="Find a doctor"
        subtitle="Browse experienced specialists, check chamber schedules and book your visit online."
      />

      {isLoading ? (
        <CardSkeleton count={8} />
      ) : error ? (
        <Message variant="danger">{error?.data?.message || "Unable to load doctors."}</Message>
      ) : (
        <>
          <div className="eh-filter-bar">
            <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
              <SearchBox
                initialValue={keyword}
                onChange={setKeyword}
                onSubmit={setKeyword}
                placeholder="Search by name, specialty or chamber…"
              />
            </div>
            <span className="eh-muted eh-text-sm ms-auto">
              {filtered.length} of {doctors?.length || 0} doctors
            </span>
          </div>

          <div className="eh-chip-row mb-4">
            {specialists.map((s) => (
              <button
                key={s}
                type="button"
                className={`eh-chip ${specialist === s ? "active" : ""}`}
                onClick={() => setSpecialist(s)}
              >
                {s}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<FaSearch />}
              title="No doctors found"
              message="Try a different search or clear the filters."
              action={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setKeyword("");
                    setSpecialist("All");
                  }}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <div className="eh-grid eh-grid-doctors">
              {filtered.map((doctor) => (
                <Doctor key={doctor._id} doctor={doctor} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DoctorScreen;
