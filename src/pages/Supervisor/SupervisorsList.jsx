import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "react-toastify";
import {
  Search,
  Mail,
  ExternalLink,
  BookOpen,
  Users,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

const LEVEL_LABELS = {
  U: "Undergraduate (U)",
  P: "Postgraduate (P)",
  "U & P": "Both (U & P)",
};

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

const SupervisorAvatar = ({ photoUrl, name }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (photoUrl && !imgFailed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        onError={() => setImgFailed(true)}
        className="w-16 h-16 rounded-full object-cover border-2 border-[#3368A0]/80 shrink-0 bg-slate-100"
      />
    );
  }

  return (
    <div className="w-16 h-16 rounded-full bg-[#3368A0]/10 border-2 border-[#3368A0]/30 flex items-center justify-center shrink-0">
      <span className="text-lg font-bold text-[#3368A0]">
        {getInitials(name)}
      </span>
    </div>
  );
};

const SupervisorsList = () => {
  const [supervisors, setSupervisors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [designationFilter, setDesignationFilter] = useState("all");

  const fetchSupervisors = async (forceRefresh = false) => {
    try {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");
      const url = forceRefresh
        ? `${API_BASE}/bracu-supervisors?refresh=true`
        : `${API_BASE}/bracu-supervisors`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch BRACU CSE supervisors");
      const data = await res.json();
      setSupervisors(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      const msg = err.message || "Could not load supervisors";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSupervisors(false);
  }, []);

  const designations = useMemo(() => {
    const set = new Set();
    supervisors.forEach((s) => {
      if (s.designation) set.add(s.designation);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [supervisors]);

  const stats = useMemo(() => {
    const total = supervisors.length;
    const accepting = supervisors.filter((s) => s.accepting).length;
    const notAccepting = total - accepting;
    return { total, accepting, notAccepting };
  }, [supervisors]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return supervisors.filter((sup) => {
      if (statusFilter === "accepting" && !sup.accepting) return false;
      if (statusFilter === "not_accepting" && sup.accepting) return false;
      if (levelFilter !== "all" && sup.levelBadge !== levelFilter) return false;
      if (
        designationFilter !== "all" &&
        sup.designation !== designationFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        sup.name?.toLowerCase().includes(q) ||
        sup.email?.toLowerCase().includes(q) ||
        sup.designation?.toLowerCase().includes(q)
      );
    });
  }, [supervisors, search, statusFilter, levelFilter, designationFilter]);

  const PAGE_SIZE = 18;
  const [page, setPage] = useState(1);
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, levelFilter, designationFilter]);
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

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "all" ||
    levelFilter !== "all" ||
    designationFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setLevelFilter("all");
    setDesignationFilter("all");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
        <span className="loading loading-spinner loading-lg text-[#3368A0]" />
        <p className="text-gray-600 mt-4 text-lg">
          Loading BRACU CSE supervisors...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2EFE7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Page Header */}
        <section className="relative isolate mb-7 overflow-hidden rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-brand-100/60 p-6 sm:p-8">
          <div aria-hidden="true" className="absolute -right-10 -top-20 -z-10 h-64 w-64 rounded-full border border-brand-300/50 sm:right-12 sm:top-1/2 sm:-translate-y-1/2">
            <div className="absolute inset-7 rounded-full border border-brand-300/40" />
            <div className="absolute inset-14 rounded-full border border-brand-300/30" />
          </div>
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[.18em] text-brand-700">BRACU / CSE research directory</p>
              <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                Meet your next <span className="text-brand-600">research supervisor.</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
                Explore faculty expertise and check supervision availability.
              </p>
            </div>
            <button
              onClick={() => fetchSupervisors(true)}
              disabled={refreshing}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-brand-200 bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:text-brand-700 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              {refreshing ? "Refreshing..." : "Refresh directory"}
            </button>
          </div>
        </section>

        {/* Summary Stats */}
        <div className="mb-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="group flex items-center gap-4 rounded-2xl border border-brand-100 bg-white p-4 shadow-sm transition hover:border-brand-300">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-medium uppercase tracking-[.14em] text-slate-500">
                Total Supervisors
              </p>
              <p className="font-display text-3xl font-bold leading-tight text-slate-900">{stats.total}</p>
            </div>
          </div>

          <div className="group flex items-center gap-4 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm transition hover:border-emerald-300">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-medium uppercase tracking-[.14em] text-slate-500">
                Accepting
              </p>
              <p className="font-display text-3xl font-bold leading-tight text-emerald-700">
                {stats.accepting}
              </p>
            </div>
          </div>

          <div className="group flex items-center gap-4 rounded-2xl border border-rose-200 bg-white p-4 shadow-sm transition hover:border-rose-300">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-medium uppercase tracking-[.14em] text-slate-500">
                Not Accepting
              </p>
              <p className="font-display text-3xl font-bold leading-tight text-rose-700">
                {stats.notAccepting}
              </p>
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <section className="mb-8 rounded-2xl border border-brand-100 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Search className="h-4 w-4" /></span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Find a supervisor</h2>
              <p className="text-xs text-slate-500">Search by name or refine by level, designation, and availability.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            {/* Search */}
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, or designation..."
                className="min-h-11 w-full rounded-xl border border-brand-100 bg-[#F2EFE7]/45 py-2.5 pl-10 pr-4 text-sm text-slate-800 transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            {/* Level Filter */}
            <div className="md:col-span-3">
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                aria-label="Filter by supervising level"
                className="min-h-11 w-full rounded-xl border border-brand-100 bg-[#F2EFE7]/45 px-3 py-2.5 text-sm text-slate-800 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
              >
                <option value="all">All Levels</option>
                <option value="U">Undergraduate (U)</option>
                <option value="P">Postgraduate (P)</option>
                <option value="U & P">Both (U & P)</option>
              </select>
            </div>

            {/* Designation Filter */}
            <div className="md:col-span-4">
              <select
                value={designationFilter}
                onChange={(e) => setDesignationFilter(e.target.value)}
                aria-label="Filter by designation"
                className="min-h-11 w-full rounded-xl border border-brand-100 bg-[#F2EFE7]/45 px-3 py-2.5 text-sm text-slate-800 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
              >
                <option value="all">All Designations</option>
                {designations.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Status Pills + Results Count */}
          <div className="mt-4 flex flex-col gap-3 border-t border-brand-50 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: "all", label: "All" },
                { key: "accepting", label: "Accepting" },
                { key: "not_accepting", label: "Not Accepting" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setStatusFilter(opt.key)}
                  className={`min-h-9 rounded-full px-4 py-2 text-xs font-semibold transition ${
                    statusFilter === opt.key
                      ? "bg-brand-600 text-white shadow-sm"
                      : "bg-[#F2EFE7] text-slate-700 hover:bg-brand-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span>
                  Showing <strong className="text-slate-800">{filtered.length}</strong> of{" "}
                <strong className="text-slate-800">{supervisors.length}</strong> supervisors
              </span>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="font-semibold text-brand-700 underline-offset-4 hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Error State */}
        {error && !supervisors.length ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
            <p className="text-rose-600 font-medium mb-4">{error}</p>
            <button
              onClick={() => fetchSupervisors(true)}
              className="px-5 py-2.5 bg-[#3368A0] text-white rounded-lg hover:bg-[#3368A0] transition text-sm font-medium"
            >
              Try Again
            </button>
          </div>
        ) : !filtered.length ? (
          <div className="rounded-2xl border border-dashed border-brand-200 bg-white p-10 text-center shadow-sm">
            <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Search className="h-5 w-5" /></span>
            <h2 className="font-display text-2xl font-semibold text-slate-900">No supervisors found</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              No supervisors match your current filters.
            </p>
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {paged.map((sup) => (
              <div
                key={sup.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-lg"
              >
                <div>
                  {/* Top Badges */}
                  <div className="mb-5 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        sup.accepting
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          sup.accepting ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                      />
                      {sup.status || (sup.accepting ? "Accepting" : "Not Accepting")}
                    </span>

                    {sup.levelBadge && (
                      <span
                        title={LEVEL_LABELS[sup.levelBadge] || sup.levelBadge}
                        className="rounded-md border border-brand-100 bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700"
                      >
                        {sup.levelBadge}
                      </span>
                    )}
                  </div>

                  {/* Avatar + Name */}
                  <div className="mb-4 flex items-center gap-4">
                    <SupervisorAvatar photoUrl={sup.photoUrl} name={sup.name} />
                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-semibold leading-snug text-slate-900 transition-colors group-hover:text-brand-700">
                        {sup.name}
                      </h3>
                      <p className="text-sm text-slate-600 mt-0.5">
                        {sup.designation || "Faculty"}
                      </p>
                    </div>
                  </div>

                  {/* Email */}
                  {sup.email && (
                    <a
                      href={`mailto:${sup.email}`}
                      className="mb-4 inline-flex items-center gap-2 break-all text-sm text-slate-600 transition-colors hover:text-brand-700"
                    >
                      <Mail className="w-4 h-4 shrink-0 text-slate-400" />
                      <span>{sup.email}</span>
                    </a>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-brand-50 pt-4">
                  <Link
                    to={`/synopsis?supervisor=${encodeURIComponent(sup.name)}`}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-600 hover:text-white"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    View Synopses
                  </Link>

                  {sup.profileUrl && (
                    <a
                      href={sup.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-brand-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50"
                    >
                      BRACU Profile
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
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
    </div>
  );
};

export default SupervisorsList;
