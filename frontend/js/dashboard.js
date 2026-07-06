document.addEventListener('DOMContentLoaded', () => {
    // 1. Auth Check - redirect if unauthorized!
    const token = localStorage.getItem('supabaseToken');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    const API_BASE = 'http://localhost:8080/api/jobs';
    const authHeaders = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    };

    // Application State
    let allJobs = [];
    let currentFilter = 'ALL';
    let chartInstance = null;
    let isEditing = false;
    
    // UI DOM Elements
    const jobGrid = document.getElementById('jobGrid');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const emptyState = document.getElementById('emptyState');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const jobForm = document.getElementById('jobForm');
    const jobModal = new bootstrap.Modal(document.getElementById('jobFormModal'));
    
    // Theme logic - retrieve memory of Dark Mode 
    const darkModeToggle = document.getElementById('darkModeToggle');
    const htmlElement = document.documentElement;
    const isDark = localStorage.getItem('darkMode') === 'true';
    if(isDark) {
        darkModeToggle.checked = true;
        htmlElement.setAttribute('data-bs-theme', 'dark');
    }
    
    darkModeToggle.addEventListener('change', (e) => {
        const dark = e.target.checked;
        htmlElement.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
        localStorage.setItem('darkMode', dark);
        renderChart(); // Redraw chart for color theme changes
    });

    // 2. Fetch Jobs dynamically via Spring Boot API
    async function fetchJobs() {
        try {
            const res = await fetch(API_BASE, { headers: authHeaders });
            if (res.status === 401 || res.status === 403) throw new Error('Unauthorized');
            if(!res.ok) throw new Error('Failed to fetch API');
            
            allJobs = await res.json();
            updateUI();
        } catch (error) {
            console.error(error);
            if(error.message === 'Unauthorized') {
                localStorage.removeItem('supabaseToken');
                window.location.href = 'index.html';
            }
        }
    }

    // 3. Central UI update dispatcher
    function updateUI() {
        loadingIndicator.classList.add('d-none');
        updateCounters();
        renderGrid();
        renderChart();
    }

    // Update sum counter cards
    function updateCounters() {
        document.getElementById('countTotal').innerText = allJobs.length;
        document.getElementById('countInterviews').innerText = allJobs.filter(j => j.status === 'INTERVIEW').length;
        document.getElementById('countOffers').innerText = allJobs.filter(j => j.status === 'OFFER').length;
        document.getElementById('countRejected').innerText = allJobs.filter(j => j.status === 'REJECTED').length;
    }

    // 4. Render Grid of Bootstrap Cards
    function renderGrid() {
        jobGrid.innerHTML = '';
        const filtered = currentFilter === 'ALL' 
            ? allJobs 
            : allJobs.filter(j => j.status === currentFilter);

        if (filtered.length === 0) {
            emptyState.classList.remove('d-none');
        } else {
            emptyState.classList.add('d-none');
            
            filtered.forEach(job => {
                const col = document.createElement('div');
                col.className = 'col-md-6 mb-2';
                // HTML Injection for the job card
                col.innerHTML = `
                    <div class="card border border-light-subtle shadow-sm h-100 card-hover-effect rounded-4">
                        <div class="card-body p-4">
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <h5 class="fw-bold text-truncate mb-0" title="${job.companyName}">${job.companyName}</h5>
                                ${getStatusBadge(job.status)}
                            </div>
                            <h6 class="text-primary fw-medium mb-3">${job.role}</h6>
                            <div class="small mb-3 text-muted">
                                📅 Applied: <span class="fw-medium text-body">${job.dateApplied}</span>
                            </div>
                            ${job.notes ? `<p class="small text-muted mb-3"><span class="fw-medium">Notes:</span> ${job.notes}</p>` : ''}
                            
                            <div class="d-flex gap-2">
                                <button class="btn btn-sm btn-outline-primary flex-grow-1 edit-btn rounded-pill fw-semibold" data-id="${job.id}">Edit</button>
                                <button class="btn btn-sm btn-outline-danger delete-btn rounded-pill" data-id="${job.id}">Delete</button>
                            </div>
                        </div>
                    </div>
                `;
                jobGrid.appendChild(col);
            });
            attachActionListeners();
        }
    }

    // Helper to get visually distinct status badges
    function getStatusBadge(status) {
        const map = {
            'APPLIED': 'bg-secondary',
            'INTERVIEW': 'bg-warning text-dark',
            'OFFER': 'bg-success',
            'REJECTED': 'bg-danger'
        };
        return `<span class="badge status-badge ${map[status]}">${status}</span>`;
    }

    // 5. Render Doughnut Chart Breakdown
    function renderChart() {
        const ctx = document.getElementById('statusChart').getContext('2d');
        const applied = allJobs.filter(j => j.status === 'APPLIED').length;
        const interview = allJobs.filter(j => j.status === 'INTERVIEW').length;
        const offer = allJobs.filter(j => j.status === 'OFFER').length;
        const rejected = allJobs.filter(j => j.status === 'REJECTED').length;

        if (allJobs.length === 0) {
            if(chartInstance) chartInstance.destroy();
            return;
        }

        const currentTextColor = htmlElement.getAttribute('data-bs-theme') === 'dark' ? '#f8fafc' : '#334155';

        if (chartInstance) chartInstance.destroy();
        
        chartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Applied', 'Interview', 'Offer', 'Rejected'],
                datasets: [{
                    data: [applied, interview, offer, rejected],
                    backgroundColor: ['#64748b', '#f59e0b', '#10b981', '#ef4444'],
                    borderWidth: 0,
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { 
                            color: currentTextColor,
                            padding: 20,
                            font: { family: 'Inter', weight: '500' }
                        }
                    }
                },
                cutout: '75%'
            }
        });
    }

    // 6. Event Listeners for Edit and Delete buttons on cards
    function attachActionListeners() {
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
                openEditModal(id);
            });
        });
        
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.target.closest('button').dataset.id;
                if(confirm('Are you sure you want to delete this application?')) {
                    await deleteJob(id);
                }
            });
        });
    }

    // Handles HTTP Delete to backend
    async function deleteJob(id) {
        try {
            const res = await fetch(`${API_BASE}/${id}`, {
                method: 'DELETE',
                headers: authHeaders
            });
            if (!res.ok) throw new Error('Delete failed');
            allJobs = allJobs.filter(j => j.id !== id);
            updateUI();
        } catch (error) {
            alert('Failed to delete job');
        }
    }

    // 7. Pill Filter buttons logic
    filterButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Update UI active styling
            filterButtons.forEach(b => {
                b.classList.remove('btn-primary', 'text-white');
                const cat = b.dataset.filter;
                // reset styling to outline based on category
                if(cat==='ALL') b.className = 'btn btn-sm btn-outline-primary filter-btn rounded-pill px-3';
                if(cat==='APPLIED') b.className = 'btn btn-sm btn-outline-secondary filter-btn rounded-pill px-3';
                if(cat==='INTERVIEW') b.className = 'btn btn-sm btn-outline-warning filter-btn rounded-pill px-3';
                if(cat==='OFFER') b.className = 'btn btn-sm btn-outline-success filter-btn rounded-pill px-3';
                if(cat==='REJECTED') b.className = 'btn btn-sm btn-outline-danger filter-btn rounded-pill px-3';
            });
            
            // Set current active
            e.target.classList.add('active');
            const cat = e.target.dataset.filter;
            if(cat==='ALL') e.target.className = 'btn btn-sm btn-primary filter-btn active rounded-pill px-3 text-white';
            if(cat==='APPLIED') e.target.className = 'btn btn-sm btn-secondary filter-btn active rounded-pill px-3 text-white';
            if(cat==='INTERVIEW') e.target.className = 'btn btn-sm btn-warning filter-btn active rounded-pill px-3 text-dark';
            if(cat==='OFFER') e.target.className = 'btn btn-sm btn-success filter-btn active rounded-pill px-3 text-white';
            if(cat==='REJECTED') e.target.className = 'btn btn-sm btn-danger filter-btn active rounded-pill px-3 text-white';
            
            currentFilter = cat;
            renderGrid();
        });
    });

    // 8. Form Submit (Add/Edit Application)
    // Setup for Adding new
    document.getElementById('addNewBtn').addEventListener('click', () => {
        isEditing = false;
        jobForm.reset();
        document.getElementById('jobId').value = '';
        document.getElementById('jobModalTitle').innerText = 'Add Application';
        document.getElementById('dateApplied').valueAsDate = new Date();
    });

    // Setup for Editing
    function openEditModal(id) {
        const job = allJobs.find(j => j.id === id);
        if(!job) return;
        
        isEditing = true;
        document.getElementById('jobModalTitle').innerText = 'Edit Application';
        document.getElementById('jobId').value = job.id;
        document.getElementById('company').value = job.companyName;
        document.getElementById('role').value = job.role;
        document.getElementById('dateApplied').value = job.dateApplied;
        document.getElementById('status').value = job.status;
        document.getElementById('notes').value = job.notes || '';
        document.getElementById('jobDesc').value = job.jobDescription || '';
        
        jobModal.show();
    }

    // Form Submission execution
    jobForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const payload = {
            companyName: document.getElementById('company').value,
            role: document.getElementById('role').value,
            dateApplied: document.getElementById('dateApplied').value,
            status: document.getElementById('status').value,
            notes: document.getElementById('notes').value,
            jobDescription: document.getElementById('jobDesc').value
        };

        const id = document.getElementById('jobId').value;
        const method = isEditing ? 'PUT' : 'POST';
        const url = isEditing ? `${API_BASE}/${id}` : API_BASE;
        
        const saveBtn = document.getElementById('saveJobBtn');
        const ogText = saveBtn.innerText;
        saveBtn.innerText = 'Saving...';
        saveBtn.disabled = true;

        try {
            const res = await fetch(url, {
                method,
                headers: authHeaders,
                body: JSON.stringify(payload)
            });
            
            if (!res.ok) throw new Error('Save failed');            
            const savedJob = await res.json();
            
            if (isEditing) {
                // Update specific index
                allJobs = allJobs.map(j => j.id === id ? savedJob : j);
            } else {
                // Prepend new to list
                allJobs.unshift(savedJob);
            }
            
            updateUI();
            jobModal.hide();
        } catch(error) {
            alert(error.message);
        } finally {
            saveBtn.innerText = ogText;
            saveBtn.disabled = false;
        }
    });

    // 9. Export CSV API hit
    document.getElementById('exportCsvBtn').addEventListener('click', async () => {
        try {
            const res = await fetch(`${API_BASE}/export/csv`, {
                headers: authHeaders
            });
            if (!res.ok) throw new Error('Export failed');
            
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'job_applications.csv';
            document.body.appendChild(a);
            a.click();
            a.remove();
        } catch (error) {
            alert('Error downloading CSV');
        }
    });

    // 10. Logout & wipe local memory
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('supabaseToken');
        window.location.href = 'index.html';
    });

    // Execute first API Pull
    fetchJobs();
});
