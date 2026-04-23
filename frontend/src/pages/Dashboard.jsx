import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const ITEM_TYPES = ["Lost", "Found"];
const emptyForm = { itemName: "", description: "", type: "Lost", location: "", date: "", contactInfo: "" };

const Dashboard = () => {
  const navigate = useNavigate();

  const [student, setStudent]       = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [items, setItems]           = useState([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching]   = useState(false);
  const [addForm, setAddForm]       = useState(emptyForm);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError]     = useState("");
  const [addSuccess, setAddSuccess] = useState("");
  const [editItem, setEditItem]     = useState(null);
  const [editForm, setEditForm]     = useState(emptyForm);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError]   = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [activeTab, setActiveTab]   = useState("all");

  // ── Fetch profile ─────────────────────────────────────────
  useEffect(() => {
    api.get("/dashboard")
      .then(res => setStudent(res.data.student))
      .catch(() => {})
      .finally(() => setPageLoading(false));
  }, []);

  // ── Fetch items ───────────────────────────────────────────
  const fetchItems = useCallback(async () => {
    setItemsLoading(true);
    try {
      const res = await api.get("/items");
      setItems(res.data.items);
    } catch { /* silent */ } finally { setItemsLoading(false); }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  // ── Logout ────────────────────────────────────────────────
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("student");
    navigate("/login");
  };

  // ── Add item ──────────────────────────────────────────────
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setAddError(""); setAddSuccess("");
    if (!addForm.itemName || !addForm.location || !addForm.contactInfo)
      return setAddError("Item Name, Location, and Contact Info are required.");

    setAddLoading(true);
    try {
      await api.post("/items", addForm);
      setAddSuccess("Item reported successfully!");
      setAddForm(emptyForm);
      fetchItems();
      setTimeout(() => { setAddSuccess(""); setActiveTab("all"); }, 1200);
    } catch (err) {
      setAddError(err.response?.data?.message || "Failed to add item.");
    } finally { setAddLoading(false); }
  };

  // ── Search ────────────────────────────────────────────────
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await api.get(`/items/search?name=${encodeURIComponent(searchQuery)}`);
      setSearchResults(res.data.items);
    } catch { setSearchResults([]); } finally { setSearching(false); }
  };

  // ── Edit ──────────────────────────────────────────────────
  const openEdit = (item) => {
    setEditItem(item);
    setEditForm({
      itemName: item.itemName, description: item.description || "",
      type: item.type, location: item.location,
      date: item.date ? item.date.split("T")[0] : "",
      contactInfo: item.contactInfo,
    });
    setEditError("");
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editForm.itemName || !editForm.location || !editForm.contactInfo)
      return setEditError("Item Name, Location, and Contact Info are required.");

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
    } finally { setEditLoading(false); }
  };

  // ── Delete ────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this item? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      await api.delete(`/items/${id}`);
      fetchItems();
      if (searchResults) setSearchResults(p => p.filter(i => i._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete item.");
    } finally { setDeletingId(null); }
  };

  // ── Render item cards ─────────────────────────────────────
  const renderCards = (list) => {
    if (!list?.length) return (
      <div className="empty-state">
        <i className="bi bi-inbox"></i>
        <p>No items found.</p>
      </div>
    );
    return (
      <div className="items-grid">
        {list.map(item => {
          const isOwner = student && item.postedBy?._id === student._id;
          return (
            <div key={item._id} className={`item-card ${item.type === "Lost" ? "lost" : "found"}`}>
              <div className="item-card-top">
                <span className={`item-badge ${item.type === "Lost" ? "badge-lost" : "badge-found"}`}>
                  {item.type === "Lost" ? "Lost" : "Found"}
                </span>
                {isOwner && <span className="item-owner-badge">My Post</span>}
              </div>
              <h5 className="item-name">{item.itemName}</h5>
              {item.description && <p className="item-desc">{item.description}</p>}
              <div className="item-meta">
                <span><i className="bi bi-geo-alt-fill"></i>{item.location}</span>
                <span><i className="bi bi-calendar3"></i>{new Date(item.date).toLocaleDateString("en-IN")}</span>
                <span><i className="bi bi-telephone-fill"></i>{item.contactInfo}</span>
                <span><i className="bi bi-person-fill"></i>{item.postedBy?.name || "—"}</span>
              </div>
              {isOwner && (
                <div className="item-actions">
                  <button id={`edit-${item._id}`} className="btn-edit" onClick={() => openEdit(item)}>
                    <i className="bi bi-pencil"></i> Edit
                  </button>
                  <button id={`del-${item._id}`} className="btn-del" onClick={() => handleDelete(item._id)}
                    disabled={deletingId === item._id}>
                    {deletingId === item._id
                      ? <><span className="spinner spinner-dark"></span> Deleting…</>
                      : <><i className="bi bi-trash"></i> Delete</>}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // ── Page loading ──────────────────────────────────────────
  if (pageLoading) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh" }}>
      <div style={{ textAlign:"center" }}>
        <span className="spinner spinner-dark" style={{ width:32, height:32, borderWidth:3 }}></span>
        <p style={{ marginTop:"1rem", color:"var(--text-muted)" }}>Loading dashboard…</p>
      </div>
    </div>
  );

  return (
    <div className="dashboard-page">

      {/* ── Navbar ── */}
      <nav className="dashboard-navbar" style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:"0.6rem" }}>
          <span className="navbar-logo-icon"><i className="bi bi-search-heart-fill"></i></span>
          <span className="navbar-brand-text">Lost &amp; Found</span>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:"0.75rem" }}>
          <div style={{ display:"flex", alignItems:"center", gap:"0.5rem" }}>
            <div className="student-avatar">{student?.name?.charAt(0).toUpperCase()}</div>
            <span className="student-name-nav">{student?.name}</span>
          </div>
          <button id="logout-btn" className="logout-btn" onClick={handleLogout}>
            <i className="bi bi-box-arrow-right"></i> Logout
          </button>
        </div>
      </nav>

      <div style={{ padding:"1.5rem", maxWidth:"1280px", margin:"0 auto" }}>

        {/* ── Welcome Banner ── */}
        <div className="welcome-banner animate-in">
          <div>
            <div className="welcome-title">Hello, <span className="highlight-name">{student?.name?.split(" ")[0]}</span></div>
            <div className="welcome-sub">Report lost items, claim found ones, and help your campus community.</div>
          </div>
          <div className="welcome-illustration"><i className="bi bi-search-heart-fill"></i></div>
        </div>

        {/* ── Stats ── */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(160px, 1fr))", gap:"1rem", marginBottom:"1.5rem" }}>
          {[
            { icon:"bi-collection-fill",       color:"#0f766e", bg:"#ccfbf1", val:items.length,                                           label:"Total Items" },
            { icon:"bi-exclamation-circle-fill",color:"#dc2626", bg:"#fef2f2", val:items.filter(i=>i.type==="Lost").length,               label:"Lost Items" },
            { icon:"bi-check-circle-fill",      color:"#16a34a", bg:"#f0fdf4", val:items.filter(i=>i.type==="Found").length,              label:"Found Items" },
            { icon:"bi-person-fill",            color:"#f59e0b", bg:"#fffbeb", val:items.filter(i=>i.postedBy?._id===student?._id).length, label:"My Posts" },
          ].map((s, idx) => (
            <div key={idx} className="stat-card animate-in" style={{ animationDelay:`${idx*0.05}s` }}>
              <div className="stat-icon" style={{ background:s.bg, color:s.color }}>
                <i className={`bi ${s.icon}`}></i>
              </div>
              <div>
                <div className="stat-value">{s.val}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Tabs ── */}
        <div className="dashboard-tabs">
          {[
            { id:"all",    icon:"bi-grid",           label:"All Items" },
            { id:"add",    icon:"bi-plus-circle",    label:"Report Item" },
            { id:"search", icon:"bi-search",         label:"Search" },
          ].map(t => (
            <button key={t.id} id={`tab-${t.id}`}
              className={`dash-tab ${activeTab === t.id ? "active" : ""}`}
              onClick={() => setActiveTab(t.id)}>
              <i className={`bi ${t.icon}`}></i> {t.label}
            </button>
          ))}
        </div>

        {/* ══ TAB: All Items ══ */}
        {activeTab === "all" && (
          <div className="tab-panel animate-in">
            <div className="panel-header">
              <span className="panel-title"><i className="bi bi-grid me-2"></i>All Reported Items</span>
              <button className="btn-ghost" onClick={fetchItems} disabled={itemsLoading}>
                <i className="bi bi-arrow-clockwise"></i> Refresh
              </button>
            </div>
            {itemsLoading
              ? <div style={{ textAlign:"center", padding:"3rem" }}><span className="spinner spinner-dark"></span></div>
              : renderCards(items)}
          </div>
        )}

        {/* ══ TAB: Report Item ══ */}
        {activeTab === "add" && (
          <div className="tab-panel animate-in">
            <div className="panel-header">
              <span className="panel-title"><i className="bi bi-plus-circle me-2"></i>Report a Lost / Found Item</span>
            </div>

            {addError && <div className="dash-alert dash-alert-danger"><i className="bi bi-exclamation-circle-fill"></i><span>{addError}</span></div>}
            {addSuccess && <div className="dash-alert dash-alert-success"><i className="bi bi-check-circle-fill"></i><span>{addSuccess}</span></div>}

            <form onSubmit={handleAddSubmit}>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))", gap:"0 1.25rem" }}>
                <div className="form-field">
                  <label htmlFor="add-itemName">Item Name *</label>
                  <input id="add-itemName" name="itemName" type="text" placeholder="e.g. Blue Wallet"
                    value={addForm.itemName} onChange={e => setAddForm(p=>({...p, itemName:e.target.value}))} />
                </div>
                <div className="form-field">
                  <label htmlFor="add-type">Type *</label>
                  <select id="add-type" name="type" value={addForm.type}
                    onChange={e => setAddForm(p=>({...p, type:e.target.value}))}>
                    {ITEM_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="add-location">Location *</label>
                  <input id="add-location" name="location" type="text" placeholder="e.g. Library Block A"
                    value={addForm.location} onChange={e => setAddForm(p=>({...p, location:e.target.value}))} />
                </div>
                <div className="form-field">
                  <label htmlFor="add-date">Date</label>
                  <input id="add-date" name="date" type="date"
                    value={addForm.date} onChange={e => setAddForm(p=>({...p, date:e.target.value}))} />
                </div>
                <div className="form-field">
                  <label htmlFor="add-contact">Contact Info *</label>
                  <input id="add-contact" name="contactInfo" type="text" placeholder="Phone or email"
                    value={addForm.contactInfo} onChange={e => setAddForm(p=>({...p, contactInfo:e.target.value}))} />
                </div>
                <div className="form-field">
                  <label htmlFor="add-desc">Description</label>
                  <textarea id="add-desc" name="description" placeholder="Describe the item..."
                    value={addForm.description} onChange={e => setAddForm(p=>({...p, description:e.target.value}))} />
                </div>
              </div>
              <button type="submit" id="add-item-btn" className="btn-submit" disabled={addLoading}>
                {addLoading ? <><span className="spinner"></span> Submitting…</> : <><i className="bi bi-send"></i> Report Item</>}
              </button>
            </form>
          </div>
        )}

        {/* ══ TAB: Search ══ */}
        {activeTab === "search" && (
          <div className="tab-panel animate-in">
            <div className="panel-header">
              <span className="panel-title"><i className="bi bi-search me-2"></i>Search Items</span>
            </div>
            <form onSubmit={handleSearch}>
              <div className="search-bar">
                <input id="search-input" type="text"
                  placeholder="Search by name, type, or location…"
                  value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                <button type="submit" id="search-btn" className="btn-submit" disabled={searching}>
                  {searching ? <span className="spinner"></span> : <><i className="bi bi-search"></i> Search</>}
                </button>
                {searchResults !== null && (
                  <button type="button" className="btn-secondary"
                    onClick={() => { setSearchQuery(""); setSearchResults(null); }}>
                    Clear
                  </button>
                )}
              </div>
            </form>

            {searchResults !== null && (
              <>
                <p style={{ color:"var(--text-muted)", fontSize:"0.875rem", marginBottom:"1rem" }}>
                  {searchResults.length} result(s) for &quot;{searchQuery}&quot;
                </p>
                {renderCards(searchResults)}
              </>
            )}
            {searchResults === null && (
              <div className="empty-state">
                <i className="bi bi-search"></i>
                <p>Type a keyword above to search items by name, type, or location.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ══ Edit Modal ══ */}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="edit-modal animate-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header-custom">
              <h5><i className="bi bi-pencil me-2"></i>Edit Item</h5>
              <button className="modal-close-btn" onClick={() => setEditItem(null)}>
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            {editError && <div className="dash-alert dash-alert-danger"><i className="bi bi-exclamation-circle-fill"></i><span>{editError}</span></div>}

            <form onSubmit={handleEditSubmit}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0 1rem" }}>
                <div className="form-field">
                  <label htmlFor="edit-itemName">Item Name *</label>
                  <input id="edit-itemName" name="itemName" type="text"
                    value={editForm.itemName} onChange={e => setEditForm(p=>({...p, itemName:e.target.value}))} />
                </div>
                <div className="form-field">
                  <label htmlFor="edit-type">Type *</label>
                  <select id="edit-type" name="type" value={editForm.type}
                    onChange={e => setEditForm(p=>({...p, type:e.target.value}))}>
                    {ITEM_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="edit-location">Location *</label>
                  <input id="edit-location" name="location" type="text"
                    value={editForm.location} onChange={e => setEditForm(p=>({...p, location:e.target.value}))} />
                </div>
                <div className="form-field">
                  <label htmlFor="edit-date">Date</label>
                  <input id="edit-date" name="date" type="date"
                    value={editForm.date} onChange={e => setEditForm(p=>({...p, date:e.target.value}))} />
                </div>
                <div className="form-field">
                  <label htmlFor="edit-contact">Contact Info *</label>
                  <input id="edit-contact" name="contactInfo" type="text"
                    value={editForm.contactInfo} onChange={e => setEditForm(p=>({...p, contactInfo:e.target.value}))} />
                </div>
                <div className="form-field">
                  <label htmlFor="edit-desc">Description</label>
                  <textarea id="edit-desc" name="description"
                    value={editForm.description} onChange={e => setEditForm(p=>({...p, description:e.target.value}))} />
                </div>
              </div>
              <div style={{ display:"flex", gap:"0.5rem", justifyContent:"flex-end", marginTop:"0.5rem" }}>
                <button type="button" className="btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
                <button type="submit" id="save-edit-btn" className="btn-submit" disabled={editLoading}>
                  {editLoading ? <><span className="spinner"></span> Saving…</> : <><i className="bi bi-floppy"></i> Save Changes</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
