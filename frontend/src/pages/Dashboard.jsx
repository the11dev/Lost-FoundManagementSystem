import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const ITEM_TYPES = ["Lost", "Found"];

const emptyForm = {
  itemName: "",
  description: "",
  type: "Lost",
  location: "",
  date: "",
  contactInfo: "",
};

const Dashboard = () => {
  const navigate = useNavigate();

  // ── Auth ──────────────────────────────────────────────────
  const [student, setStudent] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);

  // ── Items ─────────────────────────────────────────────────
  const [items, setItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(false);

  // ── Search ────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null); // null = not searched yet
  const [searching, setSearching] = useState(false);

  // ── Add Item Form ─────────────────────────────────────────
  const [addForm, setAddForm] = useState(emptyForm);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState("");
  const [addSuccess, setAddSuccess] = useState("");

  // ── Edit Modal ────────────────────────────────────────────
  const [editItem, setEditItem] = useState(null); // item being edited
  const [editForm, setEditForm] = useState(emptyForm);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // ── Delete ────────────────────────────────────────────────
  const [deletingId, setDeletingId] = useState(null);

  // ── Active Tab ────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState("all"); // "all" | "add" | "search"

  // ─────────────────────────────────────────────────────────
  // Fetch student profile (protected)
  // ─────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get("/dashboard");
        setStudent(res.data.student);
      } catch {
        // 401 handled by axios interceptor → redirects to /login
      } finally {
        setPageLoading(false);
      }
    };
    fetchProfile();
  }, []);

  // ─────────────────────────────────────────────────────────
  // Fetch all items
  // ─────────────────────────────────────────────────────────
  const fetchItems = useCallback(async () => {
    setItemsLoading(true);
    try {
      const res = await api.get("/items");
      setItems(res.data.items);
    } catch (err) {
      console.error("Failed to load items:", err);
    } finally {
      setItemsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // ─────────────────────────────────────────────────────────
  // Logout
  // ─────────────────────────────────────────────────────────
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("student");
    navigate("/login");
  };

  // ─────────────────────────────────────────────────────────
  // Add Item
  // ─────────────────────────────────────────────────────────
  const handleAddChange = (e) => {
    setAddForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setAddError("");
    setAddSuccess("");
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setAddError("");
    setAddSuccess("");
    if (!addForm.itemName || !addForm.type || !addForm.location || !addForm.contactInfo) {
      return setAddError("Item Name, Type, Location, and Contact Info are required.");
    }
    setAddLoading(true);
    try {
      await api.post("/items", addForm);
      setAddSuccess("Item reported successfully!");
      setAddForm(emptyForm);
      fetchItems();
      setTimeout(() => setActiveTab("all"), 1200);
    } catch (err) {
      setAddError(err.response?.data?.message || "Failed to add item.");
    } finally {
      setAddLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────
  // Search Items
  // ─────────────────────────────────────────────────────────
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await api.get(`/items/search?name=${encodeURIComponent(searchQuery)}`);
      setSearchResults(res.data.items);
    } catch (err) {
      console.error("Search failed:", err);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults(null);
  };

  // ─────────────────────────────────────────────────────────
  // Edit Item
  // ─────────────────────────────────────────────────────────
  const openEdit = (item) => {
    setEditItem(item);
    setEditForm({
      itemName: item.itemName,
      description: item.description || "",
      type: item.type,
      location: item.location,
      date: item.date ? item.date.split("T")[0] : "",
      contactInfo: item.contactInfo,
    });
    setEditError("");
  };

  const handleEditChange = (e) => {
    setEditForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setEditError("");
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editForm.itemName || !editForm.type || !editForm.location || !editForm.contactInfo) {
      return setEditError("Item Name, Type, Location, and Contact Info are required.");
    }
    setEditLoading(true);
    try {
      await api.put(`/items/${editItem._id}`, editForm);
      setEditItem(null);
      fetchItems();
      if (searchResults) {
        const res = await api.get(`/items/search?name=${encodeURIComponent(searchQuery)}`);
        setSearchResults(res.data.items);
      }
    } catch (err) {
      setEditError(err.response?.data?.message || "Failed to update item.");
    } finally {
      setEditLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────
  // Delete Item
  // ─────────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    setDeletingId(id);
    try {
      await api.delete(`/items/${id}`);
      fetchItems();
      if (searchResults) {
        setSearchResults((prev) => prev.filter((i) => i._id !== id));
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete item.");
    } finally {
      setDeletingId(null);
    }
  };

  // ─────────────────────────────────────────────────────────
  // Helper: render item cards
  // ─────────────────────────────────────────────────────────
  const renderItemCards = (list) => {
    if (!list || list.length === 0) {
      return (
        <div className="empty-state">
          <i className="bi bi-search"></i>
          <p>No items found.</p>
        </div>
      );
    }
    return (
      <div className="items-grid">
        {list.map((item) => {
          const isOwner = student && item.postedBy?._id === student._id;
          return (
            <div key={item._id} className={`item-card ${item.type === "Lost" ? "lost" : "found"}`}>
              <div className="item-card-top">
                <span className={`item-badge ${item.type === "Lost" ? "badge-lost" : "badge-found"}`}>
                  {item.type === "Lost" ? "🔴 Lost" : "🟢 Found"}
                </span>
                {isOwner && (
                  <span className="item-owner-badge">My Post</span>
                )}
              </div>
              <h5 className="item-name">{item.itemName}</h5>
              {item.description && <p className="item-desc">{item.description}</p>}
              <div className="item-meta">
                <span><i className="bi bi-geo-alt-fill"></i> {item.location}</span>
                <span><i className="bi bi-calendar3"></i> {new Date(item.date).toLocaleDateString()}</span>
                <span><i className="bi bi-telephone-fill"></i> {item.contactInfo}</span>
                <span><i className="bi bi-person-fill"></i> {item.postedBy?.name || "Unknown"}</span>
              </div>
              {isOwner && (
                <div className="item-actions">
                  <button
                    id={`edit-btn-${item._id}`}
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => openEdit(item)}
                  >
                    <i className="bi bi-pencil-fill me-1"></i>Edit
                  </button>
                  <button
                    id={`delete-btn-${item._id}`}
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => handleDelete(item._id)}
                    disabled={deletingId === item._id}
                  >
                    {deletingId === item._id ? (
                      <><span className="spinner-border spinner-border-sm me-1" />Deleting...</>
                    ) : (
                      <><i className="bi bi-trash-fill me-1"></i>Delete</>
                    )}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // ─────────────────────────────────────────────────────────
  // Loading Screen
  // ─────────────────────────────────────────────────────────
  if (pageLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100 dashboard-page">
        <div className="text-center">
          <div className="spinner-border text-primary" style={{ width: "3rem", height: "3rem" }} role="status" />
          <p className="mt-3 text-muted fw-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────
  // Main Render
  // ─────────────────────────────────────────────────────────
  return (
    <div className="dashboard-page">

      {/* ── Navbar ── */}
      <nav className="navbar navbar-expand-lg dashboard-navbar">
        <div className="container-fluid px-4">
          <a className="navbar-brand d-flex align-items-center gap-2" href="#">
            <span className="navbar-logo-icon"><i className="bi bi-search-heart-fill"></i></span>
            <span className="navbar-brand-text">Lost &amp; Found</span>
          </a>

          <div className="ms-auto d-flex align-items-center gap-3">
            <div className="navbar-student-info d-none d-md-flex align-items-center gap-2">
              <div className="student-avatar">{student?.name?.charAt(0).toUpperCase()}</div>
              <span className="student-name-nav">{student?.name}</span>
            </div>
            <button id="logout-btn" className="btn btn-outline-danger btn-sm logout-btn" onClick={handleLogout}>
              <i className="bi bi-box-arrow-right me-1"></i>Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="container-fluid px-4 py-4">

        {/* ── Welcome Banner ── */}
        <div className="welcome-banner animate-in mb-4">
          <div className="welcome-content">
            <h2 className="welcome-title">
              Welcome, <span className="highlight-name">{student?.name?.split(" ")[0]}</span>! 👋
            </h2>
            <p className="welcome-sub">Report lost items, find what others have found, and help your campus community.</p>
          </div>
          <div className="welcome-illustration">
            <i className="bi bi-search-heart-fill"></i>
          </div>
        </div>

        {/* ── Stats Row ── */}
        <div className="row g-3 mb-4">
          <div className="col-6 col-md-3">
            <div className="stat-card animate-in" style={{ animationDelay: "0.05s" }}>
              <div className="stat-icon" style={{ background: "rgba(99,102,241,0.15)", color: "#6366f1" }}>
                <i className="bi bi-collection-fill"></i>
              </div>
              <div className="stat-value">{items.length}</div>
              <div className="stat-label">Total Items</div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="stat-card animate-in" style={{ animationDelay: "0.1s" }}>
              <div className="stat-icon" style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444" }}>
                <i className="bi bi-exclamation-circle-fill"></i>
              </div>
              <div className="stat-value">{items.filter(i => i.type === "Lost").length}</div>
              <div className="stat-label">Lost Items</div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="stat-card animate-in" style={{ animationDelay: "0.15s" }}>
              <div className="stat-icon" style={{ background: "rgba(16,185,129,0.15)", color: "#10b981" }}>
                <i className="bi bi-check-circle-fill"></i>
              </div>
              <div className="stat-value">{items.filter(i => i.type === "Found").length}</div>
              <div className="stat-label">Found Items</div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="stat-card animate-in" style={{ animationDelay: "0.2s" }}>
              <div className="stat-icon" style={{ background: "rgba(245,158,11,0.15)", color: "#f59e0b" }}>
                <i className="bi bi-person-fill"></i>
              </div>
              <div className="stat-value">{items.filter(i => i.postedBy?._id === student?._id).length}</div>
              <div className="stat-label">My Posts</div>
            </div>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="dashboard-tabs mb-4">
          <button
            id="tab-all"
            className={`dash-tab ${activeTab === "all" ? "active" : ""}`}
            onClick={() => setActiveTab("all")}
          >
            <i className="bi bi-grid-fill me-2"></i>All Items
          </button>
          <button
            id="tab-add"
            className={`dash-tab ${activeTab === "add" ? "active" : ""}`}
            onClick={() => setActiveTab("add")}
          >
            <i className="bi bi-plus-circle-fill me-2"></i>Report Item
          </button>
          <button
            id="tab-search"
            className={`dash-tab ${activeTab === "search" ? "active" : ""}`}
            onClick={() => setActiveTab("search")}
          >
            <i className="bi bi-search me-2"></i>Search
          </button>
        </div>

        {/* ══════════════════════════════════════════════
            TAB: All Items
        ══════════════════════════════════════════════ */}
        {activeTab === "all" && (
          <div className="tab-panel animate-in">
            <div className="panel-header">
              <h4 className="panel-title"><i className="bi bi-grid-fill me-2"></i>All Reported Items</h4>
              <button className="btn btn-sm btn-outline-secondary" onClick={fetchItems} disabled={itemsLoading}>
                <i className="bi bi-arrow-clockwise me-1"></i>Refresh
              </button>
            </div>
            {itemsLoading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status" />
                <p className="mt-2 text-muted">Loading items...</p>
              </div>
            ) : renderItemCards(items)}
          </div>
        )}

        {/* ══════════════════════════════════════════════
            TAB: Add Item
        ══════════════════════════════════════════════ */}
        {activeTab === "add" && (
          <div className="tab-panel animate-in">
            <div className="panel-header">
              <h4 className="panel-title"><i className="bi bi-plus-circle-fill me-2"></i>Report a Lost / Found Item</h4>
            </div>

            {addError && (
              <div className="alert alert-danger d-flex align-items-center gap-2">
                <i className="bi bi-exclamation-triangle-fill"></i><span>{addError}</span>
              </div>
            )}
            {addSuccess && (
              <div className="alert alert-success d-flex align-items-center gap-2">
                <i className="bi bi-check-circle-fill"></i><span>{addSuccess}</span>
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="add-item-form">
              <div className="row g-3">
                <div className="col-md-6">
                  <div className="form-floating">
                    <input
                      type="text"
                      className="form-control"
                      id="add-itemName"
                      name="itemName"
                      placeholder="Item Name"
                      value={addForm.itemName}
                      onChange={handleAddChange}
                      required
                    />
                    <label htmlFor="add-itemName"><i className="bi bi-tag me-2"></i>Item Name *</label>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-floating">
                    <select
                      className="form-select"
                      id="add-type"
                      name="type"
                      value={addForm.type}
                      onChange={handleAddChange}
                    >
                      {ITEM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <label htmlFor="add-type"><i className="bi bi-toggles me-2"></i>Type *</label>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-floating">
                    <input
                      type="text"
                      className="form-control"
                      id="add-location"
                      name="location"
                      placeholder="Location"
                      value={addForm.location}
                      onChange={handleAddChange}
                      required
                    />
                    <label htmlFor="add-location"><i className="bi bi-geo-alt me-2"></i>Location *</label>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-floating">
                    <input
                      type="date"
                      className="form-control"
                      id="add-date"
                      name="date"
                      value={addForm.date}
                      onChange={handleAddChange}
                    />
                    <label htmlFor="add-date"><i className="bi bi-calendar me-2"></i>Date</label>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-floating">
                    <input
                      type="text"
                      className="form-control"
                      id="add-contactInfo"
                      name="contactInfo"
                      placeholder="Contact Info"
                      value={addForm.contactInfo}
                      onChange={handleAddChange}
                      required
                    />
                    <label htmlFor="add-contactInfo"><i className="bi bi-telephone me-2"></i>Contact Info *</label>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-floating">
                    <textarea
                      className="form-control"
                      id="add-description"
                      name="description"
                      placeholder="Description"
                      value={addForm.description}
                      onChange={handleAddChange}
                      style={{ height: "58px" }}
                    />
                    <label htmlFor="add-description"><i className="bi bi-card-text me-2"></i>Description</label>
                  </div>
                </div>

                <div className="col-12">
                  <button
                    type="submit"
                    id="add-item-btn"
                    className="btn btn-primary btn-lg px-5"
                    disabled={addLoading}
                  >
                    {addLoading ? (
                      <><span className="spinner-border spinner-border-sm me-2" />Submitting...</>
                    ) : (
                      <><i className="bi bi-send-fill me-2"></i>Report Item</>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* ══════════════════════════════════════════════
            TAB: Search
        ══════════════════════════════════════════════ */}
        {activeTab === "search" && (
          <div className="tab-panel animate-in">
            <div className="panel-header">
              <h4 className="panel-title"><i className="bi bi-search me-2"></i>Search Items</h4>
            </div>

            <form onSubmit={handleSearch} className="search-form mb-4">
              <div className="input-group search-group">
                <span className="input-group-text"><i className="bi bi-search"></i></span>
                <input
                  type="text"
                  className="form-control"
                  id="search-input"
                  placeholder="Search by name, type, or location..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
                <button type="submit" id="search-btn" className="btn btn-primary" disabled={searching}>
                  {searching ? <span className="spinner-border spinner-border-sm" /> : "Search"}
                </button>
                {searchResults !== null && (
                  <button type="button" className="btn btn-outline-secondary" onClick={clearSearch}>
                    Clear
                  </button>
                )}
              </div>
            </form>

            {searchResults !== null && (
              <>
                <p className="text-muted mb-3">
                  Found <strong>{searchResults.length}</strong> result(s) for &quot;{searchQuery}&quot;
                </p>
                {renderItemCards(searchResults)}
              </>
            )}

            {searchResults === null && (
              <div className="empty-state">
                <i className="bi bi-search"></i>
                <p>Enter a keyword to search items by name, type, or location.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════
          Edit Modal
      ══════════════════════════════════════════════ */}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="edit-modal animate-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header-custom">
              <h5><i className="bi bi-pencil-fill me-2"></i>Edit Item</h5>
              <button className="modal-close-btn" onClick={() => setEditItem(null)}>
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            {editError && (
              <div className="alert alert-danger d-flex align-items-center gap-2 mb-3">
                <i className="bi bi-exclamation-triangle-fill"></i><span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit}>
              <div className="row g-3">
                <div className="col-md-6">
                  <div className="form-floating">
                    <input type="text" className="form-control" id="edit-itemName" name="itemName"
                      placeholder="Item Name" value={editForm.itemName} onChange={handleEditChange} required />
                    <label htmlFor="edit-itemName">Item Name *</label>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="form-floating">
                    <select className="form-select" id="edit-type" name="type"
                      value={editForm.type} onChange={handleEditChange}>
                      {ITEM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <label htmlFor="edit-type">Type *</label>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="form-floating">
                    <input type="text" className="form-control" id="edit-location" name="location"
                      placeholder="Location" value={editForm.location} onChange={handleEditChange} required />
                    <label htmlFor="edit-location">Location *</label>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="form-floating">
                    <input type="date" className="form-control" id="edit-date" name="date"
                      value={editForm.date} onChange={handleEditChange} />
                    <label htmlFor="edit-date">Date</label>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="form-floating">
                    <input type="text" className="form-control" id="edit-contactInfo" name="contactInfo"
                      placeholder="Contact Info" value={editForm.contactInfo} onChange={handleEditChange} required />
                    <label htmlFor="edit-contactInfo">Contact Info *</label>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="form-floating">
                    <textarea className="form-control" id="edit-description" name="description"
                      placeholder="Description" value={editForm.description} onChange={handleEditChange}
                      style={{ height: "58px" }} />
                    <label htmlFor="edit-description">Description</label>
                  </div>
                </div>
                <div className="col-12 d-flex gap-2 justify-content-end">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setEditItem(null)}>
                    Cancel
                  </button>
                  <button type="submit" id="save-edit-btn" className="btn btn-primary" disabled={editLoading}>
                    {editLoading ? (
                      <><span className="spinner-border spinner-border-sm me-2" />Saving...</>
                    ) : (
                      <><i className="bi bi-floppy-fill me-2"></i>Save Changes</>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
