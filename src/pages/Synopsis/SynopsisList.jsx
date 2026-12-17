import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "react-toastify";
import {
  Search,
  Sparkles,
  ExternalLink,
  BookOpen,
  Mail,
  RefreshCw,
  X,
  FileText,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

const getPaginationItems = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis", totalPages];
  }
  if (currentPage >= totalPages - 3) {
    return [1, "ellipsis", ...Array.from({ length: 5 }, (_, index) => totalPages - 4 + index)];
  }
  return [1, "ellipsis", currentPage - 1, currentPage, currentPage + 1, "ellipsis", totalPages];
};

const getInitials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "?";

const SmallAvatar = ({ photoUrl, name, size = "w-10 h-10" }) => {
  const [failed, setFailed] = useState(false);

  if (photoUrl && !failed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        onError={() => setFailed(true)}
        className={`${size} rounded-full object-cover border border-gray-200 shrink-0 bg-slate-100`}
      />
    );
  }

  return (
    <div
      className={`${size} rounded-full bg-[#3368A0]/10 border border-[#3368A0]/30 flex items-center justify-center shrink-0`}
    >
      <span className="text-xs font-bold text-[#3368A0]">
        {getInitials(name)}
      </span>
    </div>
  );
};

const SynopsisList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSupervisorParam = searchParams.get("supervisor") || "";

  const [synopses, setSynopses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState(initialSupervisorParam);

  // Detail modal state
  const [activeSynopsis, setActiveSynopsis] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const fetchSynopses = async (forceRefresh = false) => {
    try {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");
      const url = forceRefresh
        ? `${API_BASE}/synopses?refresh=true`
        : `${API_BASE}/synopses`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch BRACU CSE synopses");
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setSynopses(list);

      if (initialSupervisorParam) {
        setSearch(initialSupervisorParam);
      }
    } catch (err) {
      console.error(err);
      const msg = err.message || "Could not load synopses";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSynopses(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const param = searchParams.get("supervisor") || "";
    if (param) {
      setSearch(param);
    }
  }, [searchParams]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeModal();
    };
    if (activeSynopsis) {
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }
  }, [activeSynopsis]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return synopses.filter((item) => {
      if (!q) return true;
      return (
        item.title?.toLowerCase().includes(q) ||
        item.supervisorName?.toLowerCase().includes(q) ||
        item.supervisorEmail?.toLowerCase().includes(q)
      );
    });
  }, [synopses, search]);

  const PAGE_SIZE = 12;
  const [page, setPage] = useState(1);
  useEffect(() => {
    setPage(1);
  }, [search]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginationItems = getPaginationItems(currentPage, totalPages);
  const paged = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  const goToPage = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const hasActiveFilters = search.trim() !== "";

  const clearFilters = () => {
    setSearch("");
    if (searchParams.has("supervisor")) {
      setSearchParams({});
    }
  };

  const openDetails = async (item) => {
    setActiveSynopsis(item);
    setDetailData(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/synopsis/detail?url=${encodeURIComponent(item.url)}`
      );
      if (!res.ok) throw new Error("Failed to load synopsis details");
      const data = await res.json();
      setDetailData(data);
    } catch (err) {
      console.error(err);
      setDetailError(err.message || "Could not load synopsis details");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeModal = () => {
    setActiveSynopsis(null);
    setDetailData(null);
    setDetailError("");
    setDetailLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
        <span className="loading loading-spinner loading-lg text-[#3368A0]" />
        <p className="text-gray-600 mt-4 text-lg">
          Loading BRACU CSE thesis synopses...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2EFE7]">
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {/* Page Header */}
        <section className="relative isolate mb-7 overflow-hidden rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-brand-100/60 p-6 sm:p-8">
          <div aria-hidden="true" className="absolute -right-8 -top-16 -z-10 h-60 w-60 rounded-full border border-brand-300/50 sm:right-14 sm:top-1/2 sm:-translate-y-1/2">
            <div className="absolute inset-8 rounded-full border border-brand-300/40" />
            <div className="absolute inset-16 rounded-full border border-brand-300/30" />
          </div>
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[.18em] text-brand-700">BRACU / CSE research topics</p>
              <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                Ideas to <span className="text-brand-600">investigate.</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
                Browse thesis synopses shared by BRACU CSE faculty and find a research direction that interests you.
              </p>
            </div>
            <button
              onClick={() => fetchSynopses(true)}
              disabled={refreshing}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-brand-200 bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:text-brand-700 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              {refreshing ? "Refreshing..." : "Refresh topics"}
            </button>
          </div>
        </section>

        {/* Search */}
        <section className="mb-8 rounded-2xl border border-brand-100 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Search className="h-4 w-4" /></span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Explore the collection</h2>
              <p className="text-xs text-slate-500">Search by topic title or supervisor.</p>
            </div>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search synopses, faculty, or email..."
              aria-label="Search thesis synopses"
              className="min-h-12 w-full rounded-xl border border-brand-100 bg-[#F2EFE7]/45 py-3 pl-11 pr-4 text-sm text-slate-800 transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <div className="mt-4 flex flex-col gap-3 border-t border-brand-50 pt-4 text-xs sm:flex-row sm:items-center sm:justify-between">
            <span className="text-slate-500">Showing <strong className="text-slate-800">{filtered.length}</strong> of <strong className="text-slate-800">{synopses.length}</strong> synopses</span>
            {hasActiveFilters && <button onClick={clearFilters} className="self-start font-semibold text-brand-700 underline-offset-4 hover:underline">Clear search</button>}
          </div>
        </section>

        {/* Error / Empty / Grid */}
        {error && !synopses.length ? (
          <div className="bg-white border border-rose-200 rounded-xl p-8 text-center">
            <p className="text-rose-600 font-medium mb-4">{error}</p>
            <button
              onClick={() => fetchSynopses(true)}
              className="px-5 py-2.5 bg-[#3368A0] text-white rounded-lg hover:bg-[#3368A0] transition text-sm font-medium"
            >
              Try Again
            </button>
          </div>
        ) : !filtered.length ? (
          <div className="rounded-2xl border border-dashed border-brand-200 bg-white p-10 text-center shadow-sm">
            <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Search className="h-5 w-5" /></span>
            <h2 className="font-display text-2xl font-semibold text-slate-900">No matching synopses</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">Try another title or supervisor name to explore more research topics.</p>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="mt-4 px-4 py-2 bg-[#3368A0] text-white rounded-lg hover:bg-[#3368A0] transition text-sm font-medium"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {paged.map((item, index) => (
                <div
                  key={item.id || item.url}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-lg"
                >
                  <div>
                    <div className="mb-5 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[.15em] text-brand-600"><Sparkles className="h-3.5 w-3.5" />Research topic</span>
                      <span className="font-mono text-[10px] text-slate-400">{String((currentPage - 1) * PAGE_SIZE + index + 1).padStart(2, "0")}</span>
                    </div>
                    <div className="mb-5 flex items-start gap-3">
                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <h3 className="font-display text-xl font-semibold leading-snug text-slate-900 transition-colors group-hover:text-brand-700">
                        {item.title}
                      </h3>
                    </div>

                    {/* Supervisor Info */}
                    <div className="mb-5 flex items-center gap-3 rounded-xl border border-brand-50 bg-[#F2EFE7]/55 p-3">
                      <SmallAvatar
                        photoUrl={item.photoUrl}
                        name={item.supervisorName}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {item.supervisorName || "BRACU CSE Faculty"}
                        </p>
                        {item.supervisorEmail && (
                          <a
                            href={`mailto:${item.supervisorEmail}`}
                            className="text-xs text-slate-600 hover:text-[#3368A0] flex items-center gap-1 truncate"
                          >
                            <Mail className="w-3 h-3 shrink-0" />
                            <span className="truncate">{item.supervisorEmail}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100">
                    <button
                      onClick={() => openDetails(item)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      View Details
                    </button>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-brand-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50"
                    >
                      BRACU CSE Link
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-2 mt-10">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm font-semibold text-slate-700 hover:bg-brand-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Prev
                </button>
                {paginationItems.map((item, index) =>
                  item === "ellipsis" ? (
                    <span
                      key={`ellipsis-${index}`}
                      aria-hidden="true"
                      className="flex h-10 w-8 select-none items-center justify-center text-slate-500"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      onClick={() => goToPage(item)}
                      aria-label={`Go to page ${item}`}
                      aria-current={item === currentPage ? "page" : undefined}
                      className={`w-10 h-10 rounded-lg text-sm font-semibold transition ${
                        item === currentPage
                          ? "bg-brand-600 text-white shadow-sm"
                          : "bg-white border border-gray-200 text-slate-700 hover:bg-brand-50"
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm font-semibold text-slate-700 hover:bg-brand-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Synopsis Detail Modal */}
      {activeSynopsis && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-start justify-between gap-4 bg-slate-50">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-slate-900 leading-snug">
                  {detailData?.title || activeSynopsis.title}
                </h2>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <SmallAvatar
                    photoUrl={detailData?.photoUrl || activeSynopsis.photoUrl}
                    name={
                      detailData?.supervisorName ||
                      activeSynopsis.supervisorName
                    }
                    size="w-9 h-9"
                  />
                  <div className="text-sm">
                    <p className="font-semibold text-slate-800">
                      {detailData?.supervisorName ||
                        activeSynopsis.supervisorName}
                      {detailData?.designation
                        ? ` · ${detailData.designation}`
                        : ""}
                    </p>
                    {(detailData?.supervisorEmail ||
                      activeSynopsis.supervisorEmail) && (
                      <p className="text-xs text-slate-600">
                        {detailData?.supervisorEmail ||
                          activeSynopsis.supervisorEmail}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={closeModal}
                aria-label="Close modal"
                className="p-2 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-200/60 transition shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1">
              {detailLoading ? (
                <div className="py-12 flex flex-col items-center justify-center">
                  <span className="loading loading-spinner loading-md text-[#3368A0]" />
                  <p className="text-sm text-gray-500 mt-3">
                    Fetching full synopsis details from BRACU CSE...
                  </p>
                </div>
              ) : detailError ? (
                <div className="py-8 text-center">
                  <p className="text-rose-600 text-sm mb-4">{detailError}</p>
                  <a
                    href={activeSynopsis.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3368A0] text-white rounded-lg text-sm font-medium"
                  >
                    Open on BRACU CSE
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              ) : detailData?.contentHtml ? (
                <div
                  className="text-sm text-slate-700 leading-relaxed space-y-3 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-slate-900 [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-slate-900 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_a]:text-[#3368A0] [&_a]:underline [&_hr]:my-4 [&_hr]:border-gray-200 [&_p]:mb-2"
                  dangerouslySetInnerHTML={{ __html: detailData.contentHtml }}
                />
              ) : (
                <p className="text-sm text-gray-600">
                  No additional detail sections were found on the BRACU CSE
                  page. Use the link below to view the original page.
                </p>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              {detailData?.profileUrl ? (
                <a
                  href={detailData.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#3368A0] hover:underline inline-flex items-center gap-1"
                >
                  Supervisor BRACU Profile
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <a
                  href={activeSynopsis.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3368A0] text-white hover:bg-[#3368A0] transition text-xs font-semibold"
                >
                  View on BRACU CSE
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-slate-700 hover:bg-gray-100 transition text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SynopsisList;
