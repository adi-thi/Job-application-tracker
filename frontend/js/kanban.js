document.addEventListener('DOMContentLoaded', () => {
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

    let allJobs = [];

    // UI Elements
    const board = document.getElementById('kanbanBoard');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const columns = document.querySelectorAll('.kanban-col');

    // Theme logic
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
    });

    async function fetchJobs() {
        try {
            const res = await fetch(API_BASE, { headers: authHeaders });
            if (!res.ok) throw new Error('Failed to fetch API');
            
            allJobs = await res.json();
            renderBoard();
        } catch (error) {
            console.error(error);
        }
    }

    function renderBoard() {
        loadingIndicator.classList.add('d-none');
        board.classList.remove('d-none');

        // Clear existing cards
        columns.forEach(col => col.innerHTML = '');

        // Reset Counters
        const counts = { 'APPLIED': 0, 'INTERVIEW': 0, 'OFFER': 0, 'REJECTED': 0 };

        // Render cards into appropriate columns
        allJobs.forEach(job => {
            const col = document.getElementById(`col-${job.status}`);
            if (col) {
                const card = createCardElement(job);
                col.appendChild(card);
                counts[job.status]++;
            }
        });

        // Update Counter Pills
        document.getElementById('count-APPLIED').innerText = counts['APPLIED'];
        document.getElementById('count-INTERVIEW').innerText = counts['INTERVIEW'];
        document.getElementById('count-OFFER').innerText = counts['OFFER'];
        document.getElementById('count-REJECTED').innerText = counts['REJECTED'];

        setupDragAndDrop();
    }

    function createCardElement(job) {
        const card = document.createElement('div');
        card.className = 'card kanban-card mb-3 shadow-sm border-0 rounded-4';
        card.draggable = true;
        card.dataset.id = job.id;
        
        const badgeColorMap = {
            'APPLIED': 'bg-secondary',
            'INTERVIEW': 'bg-warning text-dark',
            'OFFER': 'bg-success',
            'REJECTED': 'bg-danger'
        };

        const badgeClass = badgeColorMap[job.status];

        card.innerHTML = `
            <div class="card-body p-3">
                <div class="d-flex justify-content-between mb-2 align-items-start">
                    <span class="badge ${badgeClass} status-badge">${job.status}</span>
                    <small class="text-muted fw-medium text-end">${job.dateApplied}</small>
                </div>
                <h6 class="fw-bold mb-1 mt-2 text-truncate" title="${job.companyName}">${job.companyName}</h6>
                <p class="text-primary fw-medium small mb-0">${job.role}</p>
            </div>
        `;

        return card;
    }

    function setupDragAndDrop() {
        const cards = document.querySelectorAll('.kanban-card');
        
        // Drag listeners for cards
        cards.forEach(card => {
            card.addEventListener('dragstart', (e) => {
                card.classList.add('dragging');
                // Store ID being dragged
                e.dataTransfer.setData('text/plain', card.dataset.id);
                // Effect
                e.dataTransfer.effectAllowed = 'move';
            });

            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
            });
        });

        // Drop listeners for columns
        columns.forEach(col => {
            col.addEventListener('dragover', (e) => {
                e.preventDefault(); // Necessary to allow dropping
                col.classList.add('drag-over');
            });

            col.addEventListener('dragleave', () => {
                col.classList.remove('drag-over');
            });

            col.addEventListener('drop', async (e) => {
                e.preventDefault();
                col.classList.remove('drag-over');
                
                const id = e.dataTransfer.getData('text/plain');
                const draggedCard = document.querySelector(`.kanban-card[data-id="${id}"]`);
                const newStatus = col.dataset.status;

                // Only update if moving to a different column
                if (draggedCard && draggedCard.parentElement !== col) {
                    col.appendChild(draggedCard); // Move visually immediately
                    await updateJobStatus(id, newStatus);
                }
            });
        });
    }

    async function updateJobStatus(id, newStatus) {
        // Find job in local state
        const job = allJobs.find(j => j.id === id);
        if(!job) return;

        // Save old status in case of rollback
        const oldStatus = job.status;
        job.status = newStatus;

        try {
            const res = await fetch(`${API_BASE}/${id}`, {
                method: 'PUT',
                headers: authHeaders,
                body: JSON.stringify(job)
            });

            if (!res.ok) throw new Error('Failed to update status');
            
            const updatedJob = await res.json();
            
            // Update local state completely with server response
            const index = allJobs.findIndex(j => j.id === id);
            allJobs[index] = updatedJob;

            // Re-render board fully to update badges and counters
            renderBoard();

        } catch (error) {
            alert('Failed to update job status. Action reverted.');
            // Rollback
            job.status = oldStatus;
            renderBoard();
        }
    }

    // Initialize HTML API Pull
    fetchJobs();
});
