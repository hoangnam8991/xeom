// APP STATE & MOCK DATABASE
const DEFAULT_ACTIVE_PROVIDERS = [
    { id: 'p1', name: 'Trung', job: 'Xe ôm', phone: '0912345678' },
    { id: 'p2', name: 'Hoa', job: 'Làm vườn', phone: '0923456789' },
    { id: 'p3', name: 'Hoa', job: 'Gia sư', phone: '0934567890' },
    { id: 'p4', name: 'Cường', job: 'Sửa xe', phone: '0945678901' },
    { id: 'p5', name: 'Hùng', job: 'Sửa chữa', phone: '0956789012' },
    { id: 'p6', name: 'Nam', job: 'Lắp đặt điều hòa', phone: '0967890123' }
];

const DEFAULT_PENDING_REQUESTS = [
    { id: 'pr1', name: 'Tuấn', job: 'Xe ôm', phone: '0987654321' },
    { id: 'pr2', name: 'Lan', job: 'Dọn dẹp nhà', phone: '0977665544' }
];

// Initialize localStorage if not present
if (!localStorage.getItem('activeProviders')) {
    localStorage.setItem('activeProviders', JSON.stringify(DEFAULT_ACTIVE_PROVIDERS));
}
if (!localStorage.getItem('pendingRequests')) {
    localStorage.setItem('pendingRequests', JSON.stringify(DEFAULT_PENDING_REQUESTS));
}

// State variables
let activeProviders = JSON.parse(localStorage.getItem('activeProviders'));
let pendingRequests = JSON.parse(localStorage.getItem('pendingRequests'));
let currentFilter = 'Tất cả';
let isAdminLoggedIn = sessionStorage.getItem('adminLoggedIn') === 'true';

// Fixed list of job categories for registration dropdown
const BASE_JOBS = ['Xe ôm', 'Làm vườn', 'Sửa xe', 'Sửa chữa', 'Lắp đặt điều hòa', 'Gia sư'];

// DOM Elements
const views = {
    home: document.getElementById('view-home'),
    register: document.getElementById('view-register'),
    admin: document.getElementById('view-admin')
};

const navLinks = {
    home: document.getElementById('nav-home'),
    register: document.getElementById('nav-register'),
    admin: document.getElementById('nav-admin')
};

// ----------------------------------------------------
// DATABASE OPERATION UTILITIES
// ----------------------------------------------------
function saveState() {
    localStorage.setItem('activeProviders', JSON.stringify(activeProviders));
    localStorage.setItem('pendingRequests', JSON.stringify(pendingRequests));
}

// ----------------------------------------------------
// SPA ROUTING & NAVIGATION
// ----------------------------------------------------
function handleRouting() {
    const hash = window.location.hash || '#home';
    
    // Deactivate all views and nav items
    Object.values(views).forEach(view => view.classList.remove('active'));
    Object.values(navLinks).forEach(link => link.classList.remove('active'));
    
    // Activate current view and nav item
    if (hash === '#home') {
        views.home.classList.add('active');
        navLinks.home.classList.add('active');
        renderHomepage();
    } else if (hash === '#register') {
        views.register.classList.add('active');
        navLinks.register.classList.add('active');
        resetRegisterForm();
    } else if (hash === '#admin') {
        views.admin.classList.add('active');
        navLinks.admin.classList.add('active');
        checkAdminLoginState();
    }
}

window.addEventListener('hashchange', handleRouting);
window.addEventListener('DOMContentLoaded', () => {
    handleRouting();
    // Setup general event listeners
    setupEventListeners();
});

// Logo click fallback
document.getElementById('logo-link').addEventListener('click', (e) => {
    window.location.hash = '#home';
});

// ----------------------------------------------------
// HOMEPAGE: FILTER AND LISTINGS
// ----------------------------------------------------
function renderHomepage() {
    renderJobTags();
    renderProvidersGrid();
}

function renderJobTags() {
    const container = document.getElementById('job-tags-container');
    container.innerHTML = '';
    
    // Compile job list dynamically from default jobs + active provider jobs
    const activeJobs = activeProviders.map(p => p.job);
    const uniqueJobsSet = new Set([...BASE_JOBS, ...activeJobs]);
    const jobCategories = ['Tất cả', ...Array.from(uniqueJobsSet)];
    
    jobCategories.forEach(job => {
        const tag = document.createElement('div');
        tag.className = `job-tag ${currentFilter === job ? 'active' : ''}`;
        tag.textContent = job;
        tag.addEventListener('click', () => {
            currentFilter = job;
            renderHomepage();
        });
        container.appendChild(tag);
    });
}

function renderProvidersGrid() {
    const grid = document.getElementById('providers-grid');
    const resultsCountEl = document.getElementById('results-count');
    grid.innerHTML = '';
    
    // Filter providers
    const filtered = currentFilter === 'Tất cả' 
        ? activeProviders 
        : activeProviders.filter(p => p.job.toLowerCase() === currentFilter.toLowerCase());
        
    resultsCountEl.textContent = `${filtered.length} kết quả`;
    
    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-folder-open"></i>
                <p>Hiện tại chưa có người đăng ký công việc này.</p>
            </div>
        `;
        return;
    }
    
    filtered.forEach(p => {
        const card = document.createElement('div');
        card.className = 'provider-card';
        
        // Hide phone numbers partially for aesthetic unless clicked
        card.innerHTML = `
            <div class="provider-info">
                <h3>${escapeHTML(p.name)}</h3>
                <span class="provider-job">${escapeHTML(p.job)}</span>
                <div class="provider-contact">
                    <i class="fa-solid fa-phone"></i>
                    <a href="tel:${escapeHTML(p.phone)}" class="phone-link">${formatPhoneNumber(p.phone)}</a>
                </div>
            </div>
            <a href="tel:${escapeHTML(p.phone)}" class="btn btn-outline btn-block">
                <i class="fa-solid fa-phone"></i> Gọi Ngay
            </a>
        `;
        grid.appendChild(card);
    });
}

// Helper formatting/security functions
function formatPhoneNumber(num) {
    if (num.length === 10) {
        return `${num.slice(0, 4)} ${num.slice(4, 7)} ${num.slice(7)}`;
    }
    return num;
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

// ----------------------------------------------------
// REGISTRATION PROCESS
// ----------------------------------------------------
const regForm = document.getElementById('register-form');
const regJobSelect = document.getElementById('reg-job');
const customJobGroup = document.getElementById('custom-job-group');
const regCustomJobInput = document.getElementById('reg-custom-job');

regJobSelect.addEventListener('change', () => {
    if (regJobSelect.value === 'Khác') {
        customJobGroup.classList.remove('hidden');
        regCustomJobInput.setAttribute('required', 'true');
    } else {
        customJobGroup.classList.add('hidden');
        regCustomJobInput.removeAttribute('required');
    }
});

regForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('reg-name').value.trim();
    let job = regJobSelect.value;
    const phone = document.getElementById('reg-phone').value.trim();
    
    if (job === 'Khác') {
        job = regCustomJobInput.value.trim();
    }
    
    if (!name || !job || !phone) return;
    
    const newRequest = {
        id: 'pr_' + Date.now(),
        name,
        job,
        phone
    };
    
    pendingRequests.push(newRequest);
    saveState();
    
    // Show success dialog
    document.getElementById('success-overlay').classList.remove('hidden');
});

document.getElementById('btn-close-success').addEventListener('click', () => {
    document.getElementById('success-overlay').classList.add('hidden');
    resetRegisterForm();
    window.location.hash = '#home';
});

function resetRegisterForm() {
    regForm.reset();
    customJobGroup.classList.add('hidden');
    regCustomJobInput.removeAttribute('required');
}

// ----------------------------------------------------
// ADMIN AUTHENTICATION
// ----------------------------------------------------
const loginForm = document.getElementById('admin-login-form');
const adminDashboard = document.getElementById('admin-dashboard');
const loginContainer = document.getElementById('admin-login-container');
const loginErrorMsg = document.getElementById('login-error-msg');

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = document.getElementById('admin-username').value.trim();
    const pass = document.getElementById('admin-password').value.trim();
    
    if (user === 'admin' && pass === 'admin') {
        isAdminLoggedIn = true;
        sessionStorage.setItem('adminLoggedIn', 'true');
        loginErrorMsg.classList.add('hidden');
        loginForm.reset();
        checkAdminLoginState();
    } else {
        loginErrorMsg.classList.remove('hidden');
    }
});

document.getElementById('btn-admin-logout').addEventListener('click', () => {
    isAdminLoggedIn = false;
    sessionStorage.removeItem('adminLoggedIn');
    checkAdminLoginState();
});

function checkAdminLoginState() {
    if (isAdminLoggedIn) {
        loginContainer.classList.add('hidden');
        adminDashboard.classList.remove('hidden');
        renderAdminDashboard();
    } else {
        loginContainer.classList.remove('hidden');
        adminDashboard.classList.add('hidden');
    }
}

// ----------------------------------------------------
// ADMIN DASHBOARD & TABS
// ----------------------------------------------------
const tabPending = document.getElementById('tab-pending');
const tabActive = document.getElementById('tab-active');
const contentPending = document.getElementById('content-pending');
const contentActive = document.getElementById('content-active');

tabPending.addEventListener('click', () => {
    tabPending.classList.add('active');
    tabActive.classList.remove('active');
    contentPending.classList.add('active');
    contentActive.classList.remove('active');
});

tabActive.addEventListener('click', () => {
    tabActive.classList.add('active');
    tabPending.classList.remove('active');
    contentActive.classList.add('active');
    contentPending.classList.remove('active');
});

function updateAdminBadges() {
    document.getElementById('pending-badge').textContent = pendingRequests.length;
    document.getElementById('active-badge').textContent = activeProviders.length;
}

function renderAdminDashboard() {
    updateAdminBadges();
    renderPendingRequestsList();
    renderActiveProvidersList();
}

// ----------------------------------------------------
// ADMIN: PENDING REQUEST MANAGEMENT
// ----------------------------------------------------
function renderPendingRequestsList() {
    const list = document.getElementById('pending-list');
    list.innerHTML = '';
    
    if (pendingRequests.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-clock"></i>
                <p>Không có yêu cầu chờ duyệt nào.</p>
            </div>
        `;
        return;
    }
    
    pendingRequests.forEach(req => {
        const item = document.createElement('div');
        item.className = 'admin-item-card';
        item.innerHTML = `
            <div class="admin-item-details">
                <h5>${escapeHTML(req.name)}</h5>
                <div>
                    <span class="admin-item-job">${escapeHTML(req.job)}</span>
                    <span class="admin-item-phone"><i class="fa-solid fa-phone"></i> ${escapeHTML(req.phone)}</span>
                </div>
            </div>
            <div class="admin-item-actions">
                <button class="btn btn-success btn-sm btn-accept" data-id="${req.id}">
                    <i class="fa-solid fa-check"></i> Duyệt
                </button>
                <button class="btn btn-danger btn-sm btn-reject" data-id="${req.id}">
                    <i class="fa-solid fa-xmark"></i> Từ chối
                </button>
            </div>
        `;
        
        // Approve event
        item.querySelector('.btn-accept').addEventListener('click', () => {
            acceptPendingRequest(req.id);
        });
        
        // Reject event
        item.querySelector('.btn-reject').addEventListener('click', () => {
            rejectPendingRequest(req.id);
        });
        
        list.appendChild(item);
    });
}

function acceptPendingRequest(id) {
    const index = pendingRequests.findIndex(r => r.id === id);
    if (index !== -1) {
        const approved = pendingRequests[index];
        // Remove from pending
        pendingRequests.splice(index, 1);
        // Add to active
        activeProviders.push({
            id: 'p_' + Date.now(),
            name: approved.name,
            job: approved.job,
            phone: approved.phone
        });
        
        saveState();
        renderAdminDashboard();
    }
}

function rejectPendingRequest(id) {
    if (confirm('Bạn có chắc chắn muốn từ chối yêu cầu này không?')) {
        const index = pendingRequests.findIndex(r => r.id === id);
        if (index !== -1) {
            pendingRequests.splice(index, 1);
            saveState();
            renderAdminDashboard();
        }
    }
}

// ----------------------------------------------------
// ADMIN: ACTIVE PROVIDERS CRUD MANAGEMENT
// ----------------------------------------------------
function renderActiveProvidersList() {
    const list = document.getElementById('active-list');
    list.innerHTML = '';
    
    if (activeProviders.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-users-slash"></i>
                <p>Chưa có dịch vụ nào hoạt động. Nhấn nút "Thêm Người Cung Cấp" để thêm trực tiếp.</p>
            </div>
        `;
        return;
    }
    
    activeProviders.forEach(prov => {
        const item = document.createElement('div');
        item.className = 'admin-item-card';
        item.innerHTML = `
            <div class="admin-item-details">
                <h5>${escapeHTML(prov.name)}</h5>
                <div>
                    <span class="admin-item-job">${escapeHTML(prov.job)}</span>
                    <span class="admin-item-phone"><i class="fa-solid fa-phone"></i> ${escapeHTML(prov.phone)}</span>
                </div>
            </div>
            <div class="admin-item-actions">
                <button class="btn btn-outline btn-sm btn-edit" data-id="${prov.id}">
                    <i class="fa-solid fa-pen"></i> Sửa
                </button>
                <button class="btn btn-danger btn-sm btn-delete" data-id="${prov.id}">
                    <i class="fa-solid fa-trash-can"></i> Xóa
                </button>
            </div>
        `;
        
        item.querySelector('.btn-edit').addEventListener('click', () => {
            openEditModal(prov);
        });
        
        item.querySelector('.btn-delete').addEventListener('click', () => {
            deleteActiveProvider(prov.id);
        });
        
        list.appendChild(item);
    });
}

function deleteActiveProvider(id) {
    if (confirm('Bạn có chắc chắn muốn xóa dịch vụ này không? Thông tin sẽ bị gỡ khỏi trang chủ ngay lập tức.')) {
        const index = activeProviders.findIndex(p => p.id === id);
        if (index !== -1) {
            activeProviders.splice(index, 1);
            saveState();
            renderAdminDashboard();
        }
    }
}

// ----------------------------------------------------
// ADMIN CRUD MODAL FOR ADDING/EDITING ACTIVE PROVIDERS
// ----------------------------------------------------
const providerModal = document.getElementById('provider-modal');
const modalForm = document.getElementById('provider-modal-form');
const modalTitle = document.getElementById('modal-title');
const modalIdInput = document.getElementById('modal-provider-id');
const modalNameInput = document.getElementById('modal-name');
const modalJobSelect = document.getElementById('modal-job');
const modalCustomJobGroup = document.getElementById('modal-custom-job-group');
const modalCustomJobInput = document.getElementById('modal-custom-job');
const modalPhoneInput = document.getElementById('modal-phone');

// Setup modal conditional select input
modalJobSelect.addEventListener('change', () => {
    if (modalJobSelect.value === 'Khác') {
        modalCustomJobGroup.classList.remove('hidden');
        modalCustomJobInput.setAttribute('required', 'true');
    } else {
        modalCustomJobGroup.classList.add('hidden');
        modalCustomJobInput.removeAttribute('required');
    }
});

function openAddModal() {
    modalTitle.textContent = 'Thêm Người Cung Cấp Mới';
    modalIdInput.value = '';
    modalForm.reset();
    modalCustomJobGroup.classList.add('hidden');
    modalCustomJobInput.removeAttribute('required');
    providerModal.classList.remove('hidden');
}

function openEditModal(provider) {
    modalTitle.textContent = 'Sửa Thông Tin Dịch Vụ';
    modalIdInput.value = provider.id;
    modalNameInput.value = provider.name;
    
    // Check if the job fits standard list
    if (BASE_JOBS.includes(provider.job)) {
        modalJobSelect.value = provider.job;
        modalCustomJobGroup.classList.add('hidden');
        modalCustomJobInput.removeAttribute('required');
    } else {
        modalJobSelect.value = 'Khác';
        modalCustomJobGroup.classList.remove('hidden');
        modalCustomJobInput.value = provider.job;
        modalCustomJobInput.setAttribute('required', 'true');
    }
    
    modalPhoneInput.value = provider.phone;
    providerModal.classList.remove('hidden');
}

function closeModal() {
    providerModal.classList.add('hidden');
}

modalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const id = modalIdInput.value;
    const name = modalNameInput.value.trim();
    let job = modalJobSelect.value;
    const phone = modalPhoneInput.value.trim();
    
    if (job === 'Khác') {
        job = modalCustomJobInput.value.trim();
    }
    
    if (!name || !job || !phone) return;
    
    if (id) {
        // Edit Mode
        const index = activeProviders.findIndex(p => p.id === id);
        if (index !== -1) {
            activeProviders[index] = { id, name, job, phone };
        }
    } else {
        // Add Mode
        const newProvider = {
            id: 'p_' + Date.now(),
            name,
            job,
            phone
        };
        activeProviders.push(newProvider);
    }
    
    saveState();
    closeModal();
    renderAdminDashboard();
});

// Setup click listeners for closing modal
document.getElementById('btn-close-modal').addEventListener('click', closeModal);
document.getElementById('btn-cancel-modal').addEventListener('click', closeModal);
document.getElementById('btn-add-provider-modal').addEventListener('click', openAddModal);

// Close overlay when clicking outside
providerModal.addEventListener('click', (e) => {
    if (e.target === providerModal) {
        closeModal();
    }
});

// ----------------------------------------------------
// GLOBAL EVENT HANDLERS SETUP
// ----------------------------------------------------
function setupEventListeners() {
    // Escape key closes modal
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal();
            document.getElementById('success-overlay').classList.add('hidden');
        }
    });
}
