const API_BASE = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000/api`;

class ApiClient {
  constructor() {
    this.baseUrl = API_BASE;
  }

  getToken() {
    return localStorage.getItem('token');
  }

  setToken(token) {
    localStorage.setItem('token', token);
  }

  removeToken() {
    localStorage.removeItem('token');
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const token = this.getToken();

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(url, {
      ...options,
      headers,
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || `Request failed with status ${res.status}`);
    }

    return data;
  }

  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }

  post(endpoint, body) {
    return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) });
  }

  put(endpoint, body) {
    return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) });
  }

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }

  // Auth
  register(data) { return this.post('/auth/register', data); }
  login(data) { return this.post('/auth/login', data); }
  getMe() { return this.get('/auth/me'); }
  forceLogout(uid) { return this.post(`/auth/force-logout/${uid}`); }

  // Users
  getUsers() { return this.get('/users'); }
  getUser(collection, id) { return this.get(`/users/${collection}/${id}`); }
  updateUser(collection, id, data) { return this.put(`/users/${collection}/${id}`, data); }
  deleteUser(collection, id) { return this.delete(`/users/${collection}/${id}`); }

  // Customers
  getCustomers() { return this.get('/customers'); }
  getCustomer(id) { return this.get(`/customers/${id}`); }
  createCustomer(data) { return this.post('/customers', data); }
  updateCustomer(id, data) { return this.put(`/customers/${id}`, data); }
  deleteCustomer(id) { return this.delete(`/customers/${id}`); }

  // Orders
  getOrders() { return this.get('/orders'); }
  getOrder(id) { return this.get(`/orders/${id}`); }
  createOrder(data) { return this.post('/orders', data); }
  updateOrder(id, data) { return this.put(`/orders/${id}`, data); }
  deleteOrder(id) { return this.delete(`/orders/${id}`); }

  // Machines
  getMachines() { return this.get('/machines'); }
  getMachine(id) { return this.get(`/machines/${id}`); }
  createMachine(data) { return this.post('/machines', data); }
  updateMachine(id, data) { return this.put(`/machines/${id}`, data); }
  deleteMachine(id) { return this.delete(`/machines/${id}`); }

  // Projects
  getProjectStats() { return this.get('/projects/stats'); }
  getProjects() { return this.get('/projects'); }
  getProject(id) { return this.get(`/projects/${id}`); }
  createProject(data) { return this.post('/projects', data); }
  updateProject(id, data) { return this.put(`/projects/${id}`, data); }
  deleteProject(id) { return this.delete(`/projects/${id}`); }

  // Conversations
  getConversations() { return this.get('/conversations'); }
  getConversation(id) { return this.get(`/conversations/${id}`); }
  createConversation(data) { return this.post('/conversations', data); }
  updateConversation(id, data) { return this.put(`/conversations/${id}`, data); }
  sendMessage(convId, data) { return this.post(`/conversations/${convId}/messages`, data); }
  deleteConversation(id) { return this.delete(`/conversations/${id}`); }

  // Recycle Bin
  getRecycleBin() { return this.get('/recycle-bin'); }
  addToRecycleBin(data) { return this.post('/recycle-bin', data); }
  restoreFromRecycleBin(id) { return this.post(`/recycle-bin/${id}/restore`); }
  permanentDelete(id) { return this.delete(`/recycle-bin/${id}`); }
  clearRecycleBin() { return this.delete('/recycle-bin'); }

  // Inquiries
  getInquiries() { return this.get('/inquiries'); }
  getInquiry(id) { return this.get(`/inquiries/${id}`); }
  createInquiry(data) { return this.post('/inquiries', data); }
  updateInquiry(id, data) { return this.put(`/inquiries/${id}`, data); }
  deleteInquiry(id) { return this.delete(`/inquiries/${id}`); }

  // Locations
  trackLocation(data) { return this.post('/locations/track', data || {}); }
  getActiveLocations() { return this.get('/locations/active'); }
  getActiveLocationsByRoles(roles) { return this.get(`/locations/active?roles=${roles}`); }
  getAllLocations() { return this.get('/locations/all'); }
  getAllUsersLocations(roles) { return this.get(`/locations/all-users?roles=${roles || 'Admin,Worker,Customer'}`); }
  sendHeartbeat() { return this.post('/locations/heartbeat'); }
  deactivateLocation() { return this.post('/locations/deactivate'); }
  deleteLocation(uid) { return this.delete(`/locations/${uid}`); }
  getAnalytics() { return this.get('/locations/analytics'); }
  getGeo() { return this.get('/locations/geo'); }

  // Upload
  async uploadFile(file, folder = 'uploads', filename) {
    const formData = new FormData();
    formData.append('file', file, filename || file.name || 'upload');
    formData.append('folder', folder);

    const token = this.getToken();
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${this.baseUrl}/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Upload failed');
    return data;
  }

  async uploadMultiple(files, folder = 'uploads') {
    const formData = new FormData();
    files.forEach(f => formData.append('files', f));
    formData.append('folder', folder);

    const token = this.getToken();
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${this.baseUrl}/upload/multiple`, {
      method: 'POST',
      headers,
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Upload failed');
    return data;
  }

  async deleteFile(publicId) {
    return this.delete(`/upload/${encodeURIComponent(publicId)}`);
  }
}

const api = new ApiClient();
export default api;
