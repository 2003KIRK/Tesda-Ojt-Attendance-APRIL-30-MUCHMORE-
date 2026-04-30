// ==================== SUPER ADMIN FUNCTIONS ====================

async function checkUserRole() {
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/get_session.php');
        const data = await response.json();
        
        console.log('Role check session:', data);
        
        // Set global flag
        isSuperAdmin = data.is_super_admin === true;
        
        console.log('isSuperAdmin set to:', isSuperAdmin);
        
        if (isSuperAdmin) {
            console.log('👑 Super Admin detected - showing extra options');
            
            // Show super admin only elements
            document.querySelectorAll('.super-admin-only').forEach(el => {
                el.style.display = 'inline-block';
            });
            
            // Change header badge and title
            const dashboardTitle = document.getElementById('dashboardTitle');
            const welcomeBadge = document.getElementById('welcomeBadge');
            const adminNameSpan = document.getElementById('adminName');
            
            if (dashboardTitle) dashboardTitle.textContent = 'Super Admin Dashboard';
            if (welcomeBadge) welcomeBadge.style.display = 'flex';
            if (adminNameSpan && data.full_name) adminNameSpan.textContent = data.full_name;
            
            // Load advisor filter dropdown
            loadAdvisorFilter();
            
            // Load all students for report dropdown
            loadAllStudentsForReport();
            
            // Show all student filter in attendance section
            const allStudentFilter = document.getElementById('all-student-filter');
            if (allStudentFilter) allStudentFilter.style.display = 'inline-block';
        }
        
        return isSuperAdmin;
    } catch (error) {
        console.error('Error checking user role:', error);
        return false;
    }
}
// Load all advisors (Super Admin)
// Load all advisors (Super Admin)
async function loadAllAdvisors() {
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/get_all_advisors.php');
        const data = await response.json();
        
        if (data.success) {
            const tbody = document.getElementById('advisors-list');
            if (!tbody) return;
            
            let html = '';
            data.advisors.forEach(advisor => {
                // Determine role badge color
                let roleBadgeClass = '';
                if (advisor.role_type === 'super_admin') {
                    roleBadgeClass = 'role-super-admin';
                } else if (advisor.role_type === 'admin') {
                    roleBadgeClass = 'role-admin';
                } else {
                    roleBadgeClass = 'role-advisor';
                }
                
                html += `
                    <tr id="advisor-row-${advisor.id}">
                        <td>${advisor.full_name}</td>
                        <td>${advisor.email}</td>
                        <td><span class="role-badge ${roleBadgeClass}">${advisor.role_display}</span></td>
                        <td>${advisor.student_count} students</td>
                        <td>
                            <button class="edit-btn" onclick="editAdvisor(${advisor.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            ${advisor.is_super_admin !== 1 ? `
                                <button class="archive-btn" onclick="archiveAdvisor(${advisor.id})">
                                    <i class="fas fa-archive"></i> Archive
                                </button>
                            ` : ''}
                        </td>
                    </tr>
                `;
            });
            
            tbody.innerHTML = html;
        }
    } catch (error) {
        console.error('Error loading advisors:', error);
    }
}

// Edit advisor function
async function editAdvisor(advisorId) {
    try {
        // Fetch advisor details
        const response = await fetch(`/TESDA-ATTENDANCE/php/get_advisor_details.php?id=${advisorId}`);
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('editAdvisorId').value = data.advisor.id;
            document.getElementById('editAdvisorName').value = data.advisor.full_name;
            document.getElementById('editAdvisorEmail').value = data.advisor.email;
            document.getElementById('editAdvisorRole').value = data.advisor.role_type;
            document.getElementById('editAdvisorModal').style.display = 'flex';
        }
    } catch (error) {
        console.error('Error loading advisor:', error);
        showMessage('Error loading advisor details', 'error');
    }
}

// Update advisor
async function updateAdvisor() {
    const advisorId = document.getElementById('editAdvisorId').value;
    const full_name = document.getElementById('editAdvisorName').value;
    const email = document.getElementById('editAdvisorEmail').value;
    const role = document.getElementById('editAdvisorRole').value;
    const messageDiv = document.getElementById('editAdvisorMessage');
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/update_advisor.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                id: advisorId, 
                full_name: full_name, 
                email: email, 
                role: role 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            messageDiv.textContent = 'Advisor updated successfully!';
            messageDiv.className = 'modal-message success';
            messageDiv.style.display = 'block';
            
            setTimeout(() => {
                closeEditAdvisorModal();
                loadAllAdvisors();
                loadAdvisorFilter();
            }, 1500);
        } else {
            messageDiv.textContent = data.message || 'Error updating advisor';
            messageDiv.className = 'modal-message error';
            messageDiv.style.display = 'block';
        }
    } catch (error) {
        console.error('Error updating advisor:', error);
        messageDiv.textContent = 'Error connecting to server';
        messageDiv.className = 'modal-message error';
        messageDiv.style.display = 'block';
    }
}

// Archive advisor
async function archiveAdvisor(advisorId) {
    if (!confirm('Archive this advisor? They will no longer be able to login. You can restore them from Archived Advisors tab.')) return;
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/archive_advisor.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: advisorId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('Advisor archived successfully!', 'success');
            loadAllAdvisors(); // Refresh active list
            loadAdvisorFilter();
        } else {
            showMessage(data.message || 'Error archiving advisor', 'error');
        }
    } catch (error) {
        console.error('Error archiving advisor:', error);
        showMessage('Error archiving advisor', 'error');
    }
}

// Close edit advisor modal
function closeEditAdvisorModal() {
    document.getElementById('editAdvisorModal').style.display = 'none';
    document.getElementById('editAdvisorMessage').className = 'modal-message';
    document.getElementById('editAdvisorMessage').style.display = 'none';
}
// Load advisor filter dropdown
async function loadAdvisorFilter() {
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/get_all_advisors.php');
        const data = await response.json();
        
        if (data.success) {
            const filterSelect = document.getElementById('filterAdvisor');
            if (!filterSelect) return;
            
            let options = '<option value="">All Advisors</option>';
            data.advisors.forEach(advisor => {
                options += `<option value="${advisor.full_name}">${advisor.full_name}</option>`;
            });
            filterSelect.innerHTML = options;
        }
    } catch (error) {
        console.error('Error loading advisor filter:', error);
    }
}
// Load archived advisors
async function loadArchivedAdvisors() {
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/get_all_advisors.php?show_archived=true');
        const data = await response.json();
        
        if (data.success) {
            const tbody = document.getElementById('archived-advisors-list');
            if (!tbody) return;
            
            let html = '';
            data.advisors.forEach(advisor => {
                html += `
                    <tr id="archived-row-${advisor.id}">
                        <td>${advisor.full_name}</td>
                        <td>${advisor.email}</td>
                        <td>${advisor.role_display}</td>
                        <td>
                            <button class="restore-btn" onclick="restoreAdvisor(${advisor.id})">
                                <i class="fas fa-undo"></i> Restore
                            </button>
                        </td>
                    </tr>
                `;
            });
            
            tbody.innerHTML = html;
        }
    } catch (error) {
        console.error('Error loading archived advisors:', error);
    }
}

// Restore advisor
async function restoreAdvisor(advisorId) {
    if (!confirm('Restore this advisor? They will be able to login again.')) return;
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/restore_advisor.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: advisorId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('Advisor restored successfully!', 'success');
            loadArchivedAdvisors();
            loadAllAdvisors();
            loadAdvisorFilter();
        } else {
            showMessage(data.message || 'Error restoring advisor', 'error');
        }
    } catch (error) {
        console.error('Error restoring advisor:', error);
        showMessage('Error restoring advisor', 'error');
    }
}
// Load all students (Super Admin)
async function loadAllStudents() {
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/get_all_students.php');
        const data = await response.json();
        
        if (data.success) {
            const tbody = document.getElementById('all-students-list');
            if (!tbody) return;
            
            let html = '';
            data.students.forEach(student => {
                html += `
                    <tr id="all-student-row-${student.id}">
                        <td>${student.full_name}</td>
                        <td>${student.advisor}</td>
                        <td>${student.school || '—'}</td>
                        <td>${student.position || '—'}</td>
                        <td class="required-hours-cell">
                            <span class="hours-display">${student.required_hours}</span>
                            <input type="number" class="hours-input" value="${student.required_hours}" style="display:none;" min="0" max="1000">
                        </td>
                        <td>${Math.floor(student.completed_hours)} hrs</td>
                        <td>${Math.floor(student.remaining_hours)} hrs</td>
                        <td>
                            <button class="edit-btn" onclick="editAllStudentHours(${student.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                        </td>
                    </tr>
                `;
            });
            
            tbody.innerHTML = html;
        }
    } catch (error) {
        console.error('Error loading all students:', error);
    }
}

// Filter all students by advisor
async function filterAllStudents() {
    const advisor = document.getElementById('filterAdvisor')?.value;
    
    try {
        const url = advisor ? 
            `/TESDA-ATTENDANCE/php/get_all_students.php?advisor=${encodeURIComponent(advisor)}` :
            '/TESDA-ATTENDANCE/php/get_all_students.php';
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            const tbody = document.getElementById('all-students-list');
            if (!tbody) return;
            
            let html = '';
            data.students.forEach(student => {
                html += `
                    <tr id="all-student-row-${student.id}">
                        <td>${student.full_name}</td>
                        <td>${student.advisor}</td>
                        <td>${student.school || '—'}</td>
                        <td>${student.position || '—'}</td>
                        <td class="required-hours-cell">
                            <span class="hours-display">${student.required_hours}</span>
                            <input type="number" class="hours-input" value="${student.required_hours}" style="display:none;" min="0" max="1000">
                        </td>
                        <td>${Math.floor(student.completed_hours)} hrs</td>
                        <td>${Math.floor(student.remaining_hours)} hrs</td>
                        <td>
                            <button class="edit-btn" onclick="editAllStudentHours(${student.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                        </td>
                    </tr>
                `;
            });
            
            tbody.innerHTML = html;
        }
    } catch (error) {
        console.error('Error filtering students:', error);
    }
}

// Edit all student hours (Super Admin)
function editAllStudentHours(studentId) {
    const row = document.getElementById(`all-student-row-${studentId}`);
    if (!row) return;
    
    const displaySpan = row.querySelector('.hours-display');
    const input = row.querySelector('.hours-input');
    const editBtn = row.querySelector('.edit-btn');
    
    if (displaySpan) displaySpan.style.display = 'none';
    if (input) input.style.display = 'inline-block';
    if (editBtn) editBtn.textContent = 'Save';
    if (editBtn) editBtn.setAttribute('onclick', `saveAllStudentHours(${studentId})`);
}

// Save all student hours (Super Admin)
async function saveAllStudentHours(studentId) {
    const row = document.getElementById(`all-student-row-${studentId}`);
    if (!row) return;
    
    const input = row.querySelector('.hours-input');
    const newHours = parseInt(input ? input.value : 0);
    
    if (isNaN(newHours) || newHours < 0) {
        showMessage('Please enter a valid number of hours', 'error');
        return;
    }
    
    const editBtn = row.querySelector('.edit-btn');
    const originalText = editBtn.textContent;
    editBtn.disabled = true;
    editBtn.textContent = 'Saving...';
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/update_student_hours.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ student_id: studentId, required_hours: newHours })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('Hours updated successfully!', 'success');
            filterAllStudents(); // Reload filtered list
        } else {
            showMessage('Error: ' + data.message, 'error');
        }
    } catch (error) {
        console.error('Error saving hours:', error);
        showMessage('Error saving hours', 'error');
    } finally {
        editBtn.disabled = false;
        editBtn.textContent = originalText;
    }
}

// Show add advisor modal
function showAddAdvisorModal() {
    document.getElementById('addAdvisorModal').style.display = 'flex';
}

// Close add advisor modal
function closeAddAdvisorModal() {
    document.getElementById('addAdvisorModal').style.display = 'none';
    document.getElementById('newAdvisorName').value = '';
    document.getElementById('newAdvisorEmail').value = '';
    document.getElementById('addAdvisorMessage').className = 'modal-message';
    document.getElementById('addAdvisorMessage').style.display = 'none';
}

// Add new advisor
async function addAdvisor() {
    const name = document.getElementById('newAdvisorName').value;
    const email = document.getElementById('newAdvisorEmail').value;
    const role = document.getElementById('newAdvisorRole').value;
    const messageDiv = document.getElementById('addAdvisorMessage');
    
    if (!name || !email) {
        messageDiv.textContent = 'Please fill in all fields';
        messageDiv.className = 'modal-message error';
        messageDiv.style.display = 'block';
        return;
    }
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/add_advisor.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ full_name: name, email: email, role: role })
        });
        
        const data = await response.json();
        
        if (data.success) {
            messageDiv.textContent = 'Advisor added successfully!';
            messageDiv.className = 'modal-message success';
            messageDiv.style.display = 'block';
            
            setTimeout(() => {
                closeAddAdvisorModal();
                loadAllAdvisors();
                loadAdvisorFilter();
            }, 1500);
        } else {
            messageDiv.textContent = data.message || 'Error adding advisor';
            messageDiv.className = 'modal-message error';
            messageDiv.style.display = 'block';
        }
    } catch (error) {
        console.error('Error adding advisor:', error);
        messageDiv.textContent = 'Error connecting to server';
        messageDiv.className = 'modal-message error';
        messageDiv.style.display = 'block';
    }
}

// ==================== PASSWORD RESET REQUEST FUNCTIONS ====================

// Load reset requests - with working generate button
async function loadResetRequests() {
    console.log('📋 Loading reset requests...');
    try {
        const url = isSuperAdmin ? 
            '/TESDA-ATTENDANCE/php/get_all_reset_requests.php' : 
            '/TESDA-ATTENDANCE/php/get_reset_requests.php';
        
        const response = await fetch(url);
        const data = await response.json();
        
        console.log('📦 Reset Requests API Response:', data);
        
        const tbody = document.getElementById('reset-requests-list');
        const pendingCount = document.getElementById('pending-count');
        
        if (!tbody) {
            console.error('reset-requests-list element not found!');
            return;
        }
        
        if (!data.success) {
            tbody.innerHTML = `<tr><td colspan="6" class="loading-text">Error: ${data.message}</td></tr>`;
            return;
        }
        
        // Update pending count badge
        if (data.requests && data.requests.length > 0) {
            const pendingRequests = data.requests.filter(r => r.status === 'pending');
            if (pendingCount) pendingCount.textContent = pendingRequests.length;
        } else {
            if (pendingCount) pendingCount.textContent = '0';
        }
        
        // Check if there are no requests
        if (!data.requests || data.requests.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="loading-text">No reset requests found.<tr></tr>';
            console.log('No requests found');
            return;
        }
        
        // Build the table HTML
        let html = '';
        for (const request of data.requests) {
            let statusBadge = '';
            if (request.status === 'pending') {
                statusBadge = '<span class="status-badge-pending">Pending</span>';
            } else if (request.status === 'approved') {
                statusBadge = '<span class="status-badge-approved">Approved</span>';
            } else if (request.status === 'expired') {
                statusBadge = '<span class="status-badge-expired">Expired</span>';
            } else if (request.status === 'denied') {
                statusBadge = '<span class="status-badge-denied">Denied</span>';
            } else if (request.status === 'used') {
                statusBadge = '<span class="status-badge-used">Used</span>';
            } else {
                statusBadge = '<span class="status-badge-pending">Pending</span>';
            }
            
            // Escape special characters for onclick
            const safeName = request.student_name.replace(/'/g, "\\'").replace(/"/g, '&quot;');
            const safeEmail = request.email.replace(/'/g, "\\'").replace(/"/g, '&quot;');
            const userType = request.user_type || 'student';
            
            html += `
                <tr id="request-row-${request.id}">
                    <td>${request.student_name}</td>
                    <td>${request.email}</td>
                    <td>${formatDate(request.requested_at)}</td>
                    <td>${statusBadge}</td>
                    <td class="actions-cell">
            `;
            
            if (request.status === 'pending') {
                html += `
                    <button class="btn-generate" onclick="generateResetCode(${request.id}, '${safeName}', '${safeEmail}', '${userType}')">
                        <i class="fas fa-key"></i> Generate Code
                    </button>
                    <button class="btn-deny" onclick="denyResetRequest(${request.id})">
                        <i class="fas fa-times"></i> Deny
                    </button>
                `;
            } else if (request.status === 'approved') {
                html += `<span style="color: #4caf50;"><i class="fas fa-check"></i> Code Generated</span>`;
            } else if (request.status === 'denied') {
                html += `<span style="color: #f44336;"><i class="fas fa-times"></i> Request Denied</span>`;
            } else if (request.status === 'used') {
                html += `<span style="color: #9e9e9e;"><i class="fas fa-check-double"></i> Code Used</span>`;
            } else if (request.status === 'expired') {
                html += `<span style="color: #ff9800;"><i class="fas fa-clock"></i> Expired</span>`;
            } else {
                html += '—';
            }
            
            html += `
                    </td>
                </tr>
            `;
        }
        
        tbody.innerHTML = html;
        console.log('✅ Reset requests loaded:', data.requests.length);
        
    } catch (error) {
        console.error('Error loading reset requests:', error);
        const tbody = document.getElementById('reset-requests-list');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="6" class="loading-text">Error loading requests. Please refresh.</td></tr>';
        }
    }
}
// Generate reset code function
async function generateResetCode(requestId, userName, userEmail, userType = 'student') {
    console.log('🔑 Generating code for:', userName, 'Type:', userType, 'ID:', requestId);
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/approve_password_reset.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                request_id: requestId, 
                action: 'generate' 
            })
        });
        
        const data = await response.json();
        console.log('Generate response:', data);
        
        if (data.success && data.reset_code) {
            // Show the reset code modal
            const codeDisplay = document.getElementById('resetCodeDisplay');
            const userNameSpan = document.getElementById('codeUserName');
            const userEmailSpan = document.getElementById('codeUserEmail');
            const modal = document.getElementById('showResetCodeModal');
            
            if (codeDisplay) codeDisplay.textContent = data.reset_code;
            if (userNameSpan) userNameSpan.textContent = data.student_name || userName;
            if (userEmailSpan) userEmailSpan.textContent = data.student_email || userEmail;
            if (modal) modal.style.display = 'flex';
            
            // Reload the lists
            loadResetRequests();
            loadNotifications();
        } else {
            showMessage(data.message || 'Error generating code', 'error');
        }
    } catch (error) {
        console.error('Error generating code:', error);
        showMessage('Error generating reset code: ' + error.message, 'error');
    }
}

// Close code modal
function closeCodeModal() {
    const modal = document.getElementById('showResetCodeModal');
    if (modal) {
        modal.style.display = 'none';
    }
    const messageDiv = document.getElementById('codeMessage');
    if (messageDiv) {
        messageDiv.style.display = 'none';
        messageDiv.className = 'code-message';
    }
}

// Copy reset code to clipboard
async function copyResetCode() {
    const code = document.getElementById('resetCodeDisplay').textContent;
    const messageDiv = document.getElementById('codeMessage');
    
    try {
        await navigator.clipboard.writeText(code);
        messageDiv.textContent = '✓ Code copied to clipboard! Share it with the student.';
        messageDiv.className = 'code-message success';
        messageDiv.style.display = 'block';
        
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 3000);
    } catch (err) {
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = code;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        
        messageDiv.textContent = '✓ Code copied to clipboard! Share it with the student.';
        messageDiv.className = 'code-message success';
        messageDiv.style.display = 'block';
        
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 3000);
    }
}

// Close modal when clicking outside
window.addEventListener('click', function(e) {
    const modal = document.getElementById('showResetCodeModal');
    if (e.target === modal) {
        closeCodeModal();
    }

});

// Clean up old requests (keep only pending)
async function cleanupResetRequests() {
    const confirmed = confirm('This will remove all EXPIRED, USED, and DENIED reset requests.\n\nPending requests will be kept.\n\nAre you sure?');
    
    if (!confirmed) return;
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/cleanup_reset_requests.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage(data.message, 'success');
            // Reload the requests list
            loadResetRequests();
        } else {
            showMessage(data.message || 'Error cleaning up requests', 'error');
        }
    } catch (error) {
        console.error('Error cleaning up:', error);
        showMessage('Error cleaning up requests', 'error');
    }
}
// Global variables for current request
let currentRequestId = null;
let currentStudentName = '';
let currentStudentEmail = '';

// Open reset modal
function openResetModal(requestId, studentName, studentEmail) {
    currentRequestId = requestId;
    currentStudentName = studentName;
    currentStudentEmail = studentEmail;
    
    const modal = document.getElementById('resetPasswordModal');
    const studentNameSpan = document.getElementById('resetStudentName');
    
    if (studentNameSpan) studentNameSpan.textContent = studentName;
    if (modal) modal.style.display = 'flex';
}

// Close reset modal
function closeResetModal() {
    const modal = document.getElementById('resetPasswordModal');
    const modalMessage = document.getElementById('resetModalMessage');
    
    if (modal) modal.style.display = 'none';
    if (modalMessage) {
        modalMessage.style.display = 'none';
        modalMessage.className = 'modal-message';
    }
    currentRequestId = null;
}

// Approve reset request
async function approveResetRequest() {
    if (!currentRequestId) return;
    
    const modalMessage = document.getElementById('resetModalMessage');
    if (modalMessage) modalMessage.style.display = 'none';
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/approve_password_reset.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                request_id: currentRequestId, 
                action: 'approve' 
            })
        });
        
        const data = await response.json();
        
        if (modalMessage) {
            if (data.success) {
                modalMessage.textContent = data.message;
                modalMessage.className = 'modal-message success';
                modalMessage.style.display = 'block';
                
                // Reload requests after 2 seconds
                setTimeout(() => {
                    closeResetModal();
                    loadResetRequests();
                    loadNotifications();
                }, 2000);
            } else {
                modalMessage.textContent = data.message;
                modalMessage.className = 'modal-message error';
                modalMessage.style.display = 'block';
            }
        }
    } catch (error) {
        console.error('Error approving request:', error);
        if (modalMessage) {
            modalMessage.textContent = 'Error processing request. Please try again.';
            modalMessage.className = 'modal-message error';
            modalMessage.style.display = 'block';
        }
    }
}

// Deny reset request
async function denyResetRequest(requestId) {
    if (!confirm('Are you sure you want to deny this reset request?')) return;
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/approve_password_reset.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                request_id: requestId, 
                action: 'deny' 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('Reset request denied', 'success');
            loadResetRequests();
            loadNotifications();
        } else {
            showMessage('Error: ' + data.message, 'error');
        }
    } catch (error) {
        console.error('Error denying request:', error);
        showMessage('Error processing request', 'error');
    }
}

// Load notifications for bell dropdown
async function loadNotifications() {
    console.log('🔔 Loading notifications...');
    try {
        let unreadCount = 0;
        let notifications = [];
        
        if (isSuperAdmin) {
            // Super Admin: Get ALL reset requests and count pending ones
            const response = await fetch('/TESDA-ATTENDANCE/php/get_all_reset_requests.php');
            const data = await response.json();
            console.log('Super Admin Notifications API Response:', data);
            
            if (data.success && data.requests) {
                // Filter only pending requests
                notifications = data.requests.filter(r => r.status === 'pending');
                unreadCount = notifications.length;
            }
        } else {
            // Regular advisor: Use regular notifications endpoint
            const response = await fetch('/TESDA-ATTENDANCE/php/get_notifications.php');
            const data = await response.json();
            console.log('Regular Notifications API Response:', data);
            
            if (data.success && data.notifications) {
                notifications = data.notifications;
                unreadCount = notifications.length;
            }
        }
        
        console.log('Unread count:', unreadCount);
        
        const notificationList = document.getElementById('notificationList');
        const notificationCount = document.getElementById('notificationCount');
        const pendingBadge = document.getElementById('pendingBadge');
        
        if (notificationCount) notificationCount.textContent = unreadCount;
        if (pendingBadge) pendingBadge.textContent = unreadCount;
        
        if (!notificationList) return;
        
        if (unreadCount === 0) {
            notificationList.innerHTML = '<div class="notification-item">No pending reset requests</div>';
            return;
        }
        
        let html = '';
        for (const notif of notifications) {
            const name = notif.student_name || notif.requester_name;
            const date = notif.requested_at;
            html += `
                <div class="notification-item" onclick="viewResetRequest(${notif.id})">
                    <div class="student-name">${name}</div>
                    <div class="request-date">${formatDate(date)}</div>
                    <div class="request-message">Requested password reset</div>
                </div>
            `;
        }
        
        notificationList.innerHTML = html;
        console.log('✅ Notifications loaded:', unreadCount);
        
    } catch (error) {
        console.error('Error loading notifications:', error);
        const notificationList = document.getElementById('notificationList');
        if (notificationList) {
            notificationList.innerHTML = '<div class="notification-item">Error loading notifications</div>';
        }
    }
}
// View reset request from notification
function viewResetRequest(requestId) {
    // Switch to reset requests tab
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.getAttribute('data-tab') === 'reset-requests') {
            tab.classList.add('active');
        }
    });
    
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active-section');
    });
    
    const resetSection = document.getElementById('reset-requests-section');
    if (resetSection) resetSection.classList.add('active-section');
    
    // Highlight the specific request
    setTimeout(() => {
        const row = document.getElementById(`request-row-${requestId}`);
        if (row) {
            row.style.backgroundColor = '#fff3cd';
            row.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => {
                row.style.backgroundColor = '';
            }, 3000);
        }
    }, 100);
}

// Mark all notifications as read
async function markAllNotificationsRead() {
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/mark_notifications_read.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        
        const data = await response.json();
        
        if (data.success) {
            const notificationCount = document.getElementById('notificationCount');
            if (notificationCount) notificationCount.textContent = '0';
            loadNotifications();
        }
    } catch (error) {
        console.error('Error marking notifications read:', error);
    }
}

// Toggle notification dropdown
function initNotificationBell() {
    const bell = document.getElementById('notificationBell');
    const dropdown = document.getElementById('notificationDropdown');
    
    if (bell) {
        bell.addEventListener('click', function(e) {
            e.stopPropagation();
            if (dropdown) {
                const isVisible = dropdown.style.display === 'block';
                dropdown.style.display = isVisible ? 'none' : 'block';
                if (!isVisible) {
                    loadNotifications();
                }
            }
        });
    }
    
    // Close dropdown when clicking outside
    document.addEventListener('click', function() {
        if (dropdown) dropdown.style.display = 'none';
    });
}

// ==================== AUTHENTICATION ====================

async function checkLogin() {
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/get_session.php');
        const data = await response.json();
        
        console.log('Session data:', data);
        
        if (!data.logged_in) {
            window.location.href = '/TESDA-ATTENDANCE/html/IDLE_home.html';
            return;
        }
        
        // Check if user is authorized - use is_advisor and is_super_admin flags
        const isAuthorized = data.is_advisor === true || data.is_super_admin === true;
        
        if (!isAuthorized) {
            console.error('Not authorized - redirecting to login');
            window.location.href = '/TESDA-ATTENDANCE/html/IDLE_home.html';
            return;
        }
        
        // Set current advisor ID
        currentAdvisorId = data.user_id;
        
        // Update header with name
        const headerTitle = document.querySelector('.admin-header h1');
        if (headerTitle && data.full_name) {
            if (!headerTitle.innerHTML.includes(data.full_name)) {
                headerTitle.innerHTML += ` - ${data.full_name}`;
            }
        }
        
        // Load all data
        loadStudents();
        loadPatternTable();
        loadStudentSelect();
        loadResetRequests();
        loadNotifications();
        
    } catch (error) {
        console.error('Login check error:', error);
        window.location.href = '/TESDA-ATTENDANCE/html/IDLE_home.html';
    }
}

// ==================== STUDENT MANAGEMENT ====================

// Load students under this advisor
async function loadStudents() {
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/get_advisor_students.php');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Students data:', data);
        
        if (data.success) {
            const tbody = document.getElementById('students-list');
            const totalStudentsEl = document.getElementById('total-students');
            const totalHoursEl = document.getElementById('total-hours');
            
            if (totalStudentsEl) totalStudentsEl.textContent = data.students.length;
            
            let totalCompleted = 0;
            let html = '';
            
            if (data.students.length === 0) {
                html = '<tr><td colspan="7" class="loading-text">No students assigned to you yet.</td></tr>';
            } else {
                data.students.forEach(student => {
                    totalCompleted += student.completed_hours;
                    html += `
                        <tr id="student-row-${student.id}">
                            <td>${student.full_name}</td>
                            <td>${student.school || '—'}</td>
                            <td>${student.position || '—'}</td>
                            <td class="required-hours-cell">
                                <span class="hours-display">${student.required_hours}</span>
                                <input type="number" class="hours-input" value="${student.required_hours}" style="display:none;" min="0" max="1000">
                            </td>
                            <td>${Math.floor(student.completed_hours)} hrs</td>
                            <td>${Math.floor(student.remaining_hours)} hrs</td>
                            <td>
                                <button class="edit-btn" onclick="editHours(${student.id})">
                                    <i class="fas fa-edit"></i> Edit
                                </button>
                                <button class="save-btn" onclick="saveHours(${student.id})" style="display:none;">
                                    <i class="fas fa-save"></i> Save
                                </button>
                                <button class="cancel-btn" onclick="cancelEdit(${student.id})" style="display:none;">
                                    <i class="fas fa-times"></i> Cancel
                                </button>
                            </td>
                        </tr>
                    `;
                });
            }
            
            if (totalHoursEl) totalHoursEl.textContent = Math.floor(totalCompleted);
            if (tbody) tbody.innerHTML = html;
        } else {
            showMessage('Error loading students: ' + (data.message || 'Unknown error'), 'error');
        }
    } catch (error) {
        console.error('Error loading students:', error);
        showMessage('Error loading students: ' + error.message, 'error');
        const studentsList = document.getElementById('students-list');
        if (studentsList) studentsList.innerHTML = '<tr><td colspan="7" class="loading-text">Error loading students. Please refresh the page.</td></tr>';
    }
}

// Edit hours function
function editHours(studentId) {
    const row = document.getElementById(`student-row-${studentId}`);
    if (!row) return;
    
    const displaySpan = row.querySelector('.hours-display');
    const input = row.querySelector('.hours-input');
    const editBtn = row.querySelector('.edit-btn');
    const saveBtn = row.querySelector('.save-btn');
    const cancelBtn = row.querySelector('.cancel-btn');
    
    if (displaySpan) displaySpan.style.display = 'none';
    if (input) input.style.display = 'inline-block';
    if (editBtn) editBtn.style.display = 'none';
    if (saveBtn) saveBtn.style.display = 'inline-block';
    if (cancelBtn) cancelBtn.style.display = 'inline-block';
}

// Cancel edit
function cancelEdit(studentId) {
    const row = document.getElementById(`student-row-${studentId}`);
    if (!row) return;
    
    const displaySpan = row.querySelector('.hours-display');
    const input = row.querySelector('.hours-input');
    const editBtn = row.querySelector('.edit-btn');
    const saveBtn = row.querySelector('.save-btn');
    const cancelBtn = row.querySelector('.cancel-btn');
    
    if (input && displaySpan) input.value = displaySpan.textContent;
    
    if (displaySpan) displaySpan.style.display = 'inline-block';
    if (input) input.style.display = 'none';
    if (editBtn) editBtn.style.display = 'inline-block';
    if (saveBtn) saveBtn.style.display = 'none';
    if (cancelBtn) cancelBtn.style.display = 'none';
}

// Save hours function
async function saveHours(studentId) {
    const row = document.getElementById(`student-row-${studentId}`);
    if (!row) return;
    
    const input = row.querySelector('.hours-input');
    const newHours = parseInt(input ? input.value : 0);
    
    if (isNaN(newHours) || newHours < 0) {
        showMessage('Please enter a valid number of hours', 'error');
        return;
    }
    
    const saveBtn = row.querySelector('.save-btn');
    const cancelBtn = row.querySelector('.cancel-btn');
    const originalText = saveBtn ? saveBtn.innerHTML : '';
    
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    }
    if (cancelBtn) cancelBtn.disabled = true;
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/update_student_hours.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ student_id: studentId, required_hours: newHours })
        });
        
        const data = await response.json();
        console.log('Save response:', data);
        
        if (data.success) {
            showMessage('Hours updated successfully!', 'success');
            loadStudents();
        } else {
            showMessage('Error: ' + data.message, 'error');
            cancelEdit(studentId);
        }
    } catch (error) {
        console.error('Error saving hours:', error);
        showMessage('Error saving hours: ' + error.message, 'error');
        cancelEdit(studentId);
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = originalText;
        }
        if (cancelBtn) cancelBtn.disabled = false;
    }
}
// Load students for requirements filter
async function loadStudentsForRequirements() {
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/get_advisor_students.php');
        const data = await response.json();
        
        console.log('Students for requirements:', data);
        
        if (data.success) {
            const select = document.getElementById('filter-student');
            if (select) {
                let options = '<option value="">Select a student...</option>';
                data.students.forEach(student => {
                    options += `<option value="${student.id}">${student.full_name}</option>`;
                });
                select.innerHTML = options;
                console.log('Student dropdown populated with', data.students.length, 'students');
            } else {
                console.error('filter-student element not found!');
            }
        }
    } catch (error) {
        console.error('Error loading students:', error);
    }
}

// Load student requirements
async function loadStudentRequirements() {
    const studentId = document.getElementById('filter-student').value;
    
    console.log('Loading requirements for student ID:', studentId);
    
    if (!studentId) {
        document.getElementById('student-info-card').style.display = 'none';
        document.getElementById('requirements-grid').style.display = 'none';
        return;
    }
    
    document.getElementById('student-info-card').style.display = 'flex';
    document.getElementById('requirements-grid').style.display = 'grid';
    
    try {
        const response = await fetch(`/TESDA-ATTENDANCE/php/get_student_requirements.php?student_id=${studentId}`);
        const data = await response.json();
        
        console.log('Requirements data:', data);
        
        if (data.success) {
            // Show student info
            document.getElementById('selected-student-name').textContent = data.student_name;
            
            const studentSchool = document.getElementById('selected-student-school');
            const studentPosition = document.getElementById('selected-student-position');
            if (studentSchool) studentSchool.textContent = data.student_school || 'Not set';
            if (studentPosition) studentPosition.textContent = data.student_position || 'Not set';
            
            // Update each requirement card
            const requirements = ['endorsement', 'moa', 'intent'];
            requirements.forEach(req => {
                const reqData = data.requirements[req];
                const statusSpan = document.getElementById(`${req}-status`);
                const filenameSpan = document.getElementById(`${req}-filename`);
                const dateSpan = document.getElementById(`${req}-date`);
                const commentsSpan = document.getElementById(`${req}-comments`);
                const viewBtn = document.querySelector(`#review-${req} .btn-view`);
                const approveBtn = document.querySelector(`#review-${req} .btn-approve`);
                const rejectBtn = document.querySelector(`#review-${req} .btn-reject`);
                
                if (reqData) {
                    let statusText = '';
                    let statusClass = '';
                    if (reqData.status === 'pending') {
                        statusText = 'PENDING';
                        statusClass = 'pending';
                    } else if (reqData.status === 'approved') {
                        statusText = 'APPROVED';
                        statusClass = 'approved';
                    } else if (reqData.status === 'rejected') {
                        statusText = 'REJECTED';
                        statusClass = 'rejected';
                    }
                    
                    if (statusSpan) {
                        statusSpan.textContent = statusText;
                        statusSpan.className = `status-badge ${statusClass}`;
                    }
                    if (filenameSpan) filenameSpan.textContent = reqData.file_name;
                    if (dateSpan) dateSpan.textContent = new Date(reqData.uploaded_at).toLocaleDateString();
                    if (commentsSpan) commentsSpan.textContent = reqData.comments || '-';
                    
                    if (viewBtn) {
                        viewBtn.disabled = false;
                        viewBtn.onclick = () => window.open(reqData.file_path, '_blank');
                    }
                    if (approveBtn) approveBtn.disabled = false;
                    if (rejectBtn) rejectBtn.disabled = false;
                } else {
                    if (statusSpan) {
                        statusSpan.textContent = 'NO FILE';
                        statusSpan.className = 'status-badge no-file';
                    }
                    if (filenameSpan) filenameSpan.textContent = '-';
                    if (dateSpan) dateSpan.textContent = '-';
                    if (commentsSpan) commentsSpan.textContent = '-';
                    
                    if (viewBtn) viewBtn.disabled = true;
                    if (approveBtn) approveBtn.disabled = true;
                    if (rejectBtn) rejectBtn.disabled = true;
                }
            });
        } else {
            showMessage('Error loading requirements: ' + data.message, 'error');
        }
    } catch (error) {
        console.error('Error loading requirements:', error);
        showMessage('Error loading requirements', 'error');
    }
}

// View requirement file
function viewRequirementFile(filePath) {
    if (filePath) {
        window.open(filePath, '_blank');
    }
}

// Update requirement status
async function updateRequirementStatus(requirementType, status) {
    const studentId = document.getElementById('filter-student').value;
    const commentTextarea = document.getElementById(`${requirementType}-comment-text`);
    const comments = commentTextarea ? commentTextarea.value : '';
    
    if (!studentId) {
        showMessage('Please select a student first', 'error');
        return;
    }
    
    let confirmMsg = status === 'approved' ? 'Approve' : 'Reject and Delete';
    if (!confirm(`Are you sure you want to ${confirmMsg} this requirement? ${status === 'rejected' ? 'The file will be permanently deleted.' : ''}`)) return;
    
    const button = event.target;
    const originalText = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/update_requirement_status.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                student_id: studentId,
                requirement_type: requirementType,
                status: status,
                comments: comments
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage(data.message, 'success');
            loadStudentRequirements(); // Refresh
            if (commentTextarea) commentTextarea.value = '';
        } else {
            showMessage(data.message || 'Error updating status', 'error');
        }
    } catch (error) {
        console.error('Error updating status:', error);
        showMessage('Error updating status', 'error');
    } finally {
        button.disabled = false;
        button.innerHTML = originalText;
    }
}

// ==================== PATTERN TABLE ====================

// Load pattern table
function loadPatternTable() {
    const pattern = [
        { week: 'Week 1', days: ['Onsite', 'Onsite', 'Onsite', 'Rest', 'WFH', 'WFH'] },
        { week: 'Week 2', days: ['WFH', 'Onsite', 'Onsite', 'Onsite', 'Rest', 'WFH'] },
        { week: 'Week 3', days: ['WFH', 'WFH', 'Onsite', 'Onsite', 'Onsite', 'Rest'] },
        { week: 'Week 4', days: ['Rest', 'WFH', 'WFH', 'Onsite', 'Onsite', 'Onsite'] }
    ];
    
    const tbody = document.getElementById('pattern-table');
    if (!tbody) return;
    
    let html = '';
    pattern.forEach(week => {
        html += '<tr>';
        html += `<td><strong>${week.week}</strong></td>`;
        week.days.forEach(day => {
            let dayClass = '';
            if (day === 'Onsite') dayClass = 'onsite';
            else if (day === 'WFH') dayClass = 'wfh';
            else if (day === 'Rest') dayClass = 'rest';
            html += `<td class="${dayClass}">${day}</td>`;
        });
        html += '</tr>';
    });
    
    tbody.innerHTML = html;
}

// ==================== ATTENDANCE REPORTS ====================

// Verify advisor session
async function verifyAdvisorSession() {
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/get_session.php');
        const data = await response.json();
        
        console.log('Session verification:', data);
        
        if (!data.logged_in) {
            window.location.href = '/TESDA-ATTENDANCE/html/IDLE_home.html';
            return false;
        }
        
        if (!data.is_advisor && !data.is_admin) {
            console.error('User is not an advisor');
            window.location.href = '/TESDA-ATTENDANCE/html/Homepage.html';
            return false;
        }
        
        return true;
    } catch (error) {
        console.error('Session verification error:', error);
        return false;
    }
}

// Load student select dropdown for reports
async function loadStudentSelect() {
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/get_advisor_students.php');
        const data = await response.json();
        
        if (data.success) {
            const select = document.getElementById('report-student');
            if (!select) return;
            
            let options = '<option value="">Select a student...</option>';
            data.students.forEach(student => {
                options += `<option value="${student.id}">${student.full_name}</option>`;
            });
            select.innerHTML = options;
        }
    } catch (error) {
        console.error('Error loading students for report:', error);
    }
}

// Load attendance report
// Load attendance report (updated for Super Admin)
async function loadAttendanceReport() {
    let studentId;
    
    if (isSuperAdmin) {
        // For Super Admin, get student ID from the all-students table or filter
        studentId = document.getElementById('all-report-student')?.value;
        if (!studentId) {
            // Try to get from the regular report student select
            studentId = document.getElementById('report-student')?.value;
        }
    } else {
        studentId = document.getElementById('report-student')?.value;
    }
    
    if (!studentId) {
        showMessage('Please select a student', 'error');
        return;
    }
    
    try {
        const response = await fetch(`/TESDA-ATTENDANCE/php/get_student_attendance.php?student_id=${studentId}`);
        const data = await response.json();
        
        if (data.success) {
            displayAttendanceReport(data);
        } else {
            showMessage('Error loading report: ' + data.message, 'error');
        }
    } catch (error) {
        console.error('Error loading report:', error);
        showMessage('Error loading report', 'error');
    }
}
// Load all students for Super Admin report dropdown
async function loadAllStudentsForReport() {
    if (!isSuperAdmin) return;
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/get_all_students.php');
        const data = await response.json();
        
        if (data.success) {
            const select = document.getElementById('all-report-student');
            if (select) {
                let options = '<option value="">Select a student...</option>';
                data.students.forEach(student => {
                    options += `<option value="${student.id}">${student.full_name} (${student.advisor})</option>`;
                });
                select.innerHTML = options;
            }
        }
    } catch (error) {
        console.error('Error loading all students:', error);
    }
}

// Display attendance report
function displayAttendanceReport(data) {
    const container = document.getElementById('attendance-report');
    if (!container) return;
    
    if (!data.logs || data.logs.length === 0) {
        container.innerHTML = '<p class="loading-text">No attendance records found for this student.</p>';
        return;
    }
    
    let html = `
        <h3>${data.student_name} - Attendance Summary</h3>
        <div class="stats-summary" style="margin-bottom: 20px;">
            <div class="stat-badge">
                <i class="fas fa-calendar-check"></i>
                <span>${data.summary.total_days_worked}</span> Days Worked
            </div>
            <div class="stat-badge">
                <i class="fas fa-clock"></i>
                <span>${data.summary.total_hours_formatted}</span> Total Hours
            </div>
            <div class="stat-badge">
                <i class="fas fa-chart-line"></i>
                <span>${data.summary.attendance_rate}%</span> Attendance Rate
            </div>
            <div class="stat-badge">
                <i class="fas fa-exclamation-triangle"></i>
                <span>${data.summary.late_count}</span> Late Days
            </div>
        </div>
        
        <div class="table-container">
            <table class="report-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Day</th>
                        <th>Time In</th>
                        <th>Time Out</th>
                        <th>Hours</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    data.logs.forEach(log => {
        let statusClass = '';
        if (log.status === 'Late') statusClass = 'status-late';
        else if (log.status === 'On Time') statusClass = 'status-ontime';
        else if (log.status && log.status.includes('Completed')) statusClass = 'status-completed';
        
        html += `
            <tr>
                <td>${formatDate(log.log_date)}</td>
                <td>${log.day_of_week || '—'}</td>
                <td>${log.time_in_formatted || '—'}</td>
                <td>${log.time_out_formatted || '—'}</td>
                <td>${log.hours_display || '—'}</td>
                <td><span class="status-badge ${statusClass}">${log.status || '—'}</span></td>
            </tr>
        `;
    });
    
    html += `
                </tbody>
            </table>
        </div>
    `;
    
    container.innerHTML = html;
}

// ==================== SCHEDULE SETTINGS ====================

// Update schedule time
async function updateScheduleTime() {
    const month = document.getElementById('schedule-month')?.value;
    const startTime = document.getElementById('start-time')?.value;
    const endTime = document.getElementById('end-time')?.value;
    
    const updateBtn = document.querySelector('#update-btn');
    if (!updateBtn) return;
    
    const originalText = updateBtn.innerHTML;
    updateBtn.disabled = true;
    updateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';
    
    try {
        const response = await fetch('/TESDA-ATTENDANCE/php/update_schedule_time.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                month: month, 
                start_time: startTime, 
                end_time: endTime 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('Schedule time updated successfully!', 'success');
        } else {
            showMessage('Error: ' + data.message, 'error');
            if (data.message.includes('Unauthorized') || data.message.includes('Not logged in')) {
                setTimeout(() => {
                    window.location.href = '/TESDA-ATTENDANCE/html/IDLE_home.html';
                }, 2000);
            }
        }
    } catch (error) {
        console.error('Error updating schedule:', error);
        showMessage('Error updating schedule. Please try again.', 'error');
    } finally {
        updateBtn.disabled = false;
        updateBtn.innerHTML = originalText;
    }
}

// ==================== UTILITY FUNCTIONS ====================

// Format date
function formatDate(dateString) {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Show message
function showMessage(message, type) {
    const messageDiv = document.getElementById('message');
    if (!messageDiv) return;
    
    messageDiv.textContent = message;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';
    
    setTimeout(() => {
        messageDiv.style.display = 'none';
        messageDiv.className = 'message';
    }, 3000);
}

// Navigation tabs
function initNavigation() {
    const tabs = document.querySelectorAll('.nav-tab');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.getAttribute('data-tab');
            
            // Update active tab
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            // Show corresponding section
            document.querySelectorAll('.content-section').forEach(section => {
                section.classList.remove('active-section');
            });
            
            // Handle special tab names
            let sectionId = '';
            if (tabName === 'all-advisors') sectionId = 'all-advisors-section';
            else if (tabName === 'all-students') sectionId = 'all-students-section';
            else if (tabName === 'students') sectionId = 'students-section';
            else if (tabName === 'schedule') sectionId = 'schedule-section';
            else if (tabName === 'attendance') sectionId = 'attendance-section';
            else if (tabName === 'reset-requests') sectionId = 'reset-requests-section';
            else if (tabName === 'requirements') sectionId = 'requirements-section';
            else sectionId = `${tabName}-section`;
            
            const targetSection = document.getElementById(sectionId);
            if (targetSection) targetSection.classList.add('active-section');
            
            // Load data based on tab
            if (tabName === 'all-advisors' && isSuperAdmin) loadAllAdvisors();
            else if (tabName === 'all-students' && isSuperAdmin) filterAllStudents();
            else if (tabName === 'students') loadStudents();
            else if (tabName === 'reset-requests') loadResetRequests();
            else if (tabName === 'requirements') {
                loadStudentsForRequirements();
                // Reset display
                const requirementsGrid = document.getElementById('requirements-grid');
                const studentInfoCard = document.getElementById('student-info-card');
                if (requirementsGrid) requirementsGrid.style.display = 'none';
                if (studentInfoCard) studentInfoCard.style.display = 'none';
                // Reset dropdown
                const filterStudent = document.getElementById('filter-student');
                if (filterStudent) filterStudent.value = '';
            }
        });
    });
}

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        window.location.href = '/TESDA-ATTENDANCE/php/logout.php';
    }
}

// ==================== INITIALIZATION ====================

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
    console.log('✅ Advisor Dashboard Initialized');
    await checkLogin();
    await checkUserRole(); // Check if super admin
    initNavigation();
    initNotificationBell();
    
    // Load initial data
    loadStudents();
    loadPatternTable();
    loadStudentSelect();
    loadResetRequests();
    loadNotifications();
    
    // Initialize Requirements section elements
    const requirementsSection = document.getElementById('requirements-section');
    if (requirementsSection) {
        const requirementsGrid = document.getElementById('requirements-grid');
        const studentInfoCard = document.getElementById('student-info-card');
        if (requirementsGrid) requirementsGrid.style.display = 'none';
        if (studentInfoCard) studentInfoCard.style.display = 'none';
    }
    
    // Auto-refresh notifications every 30 seconds
    setInterval(() => {
        const resetSection = document.getElementById('reset-requests-section');
        if (resetSection && resetSection.classList.contains('active-section')) {
            loadResetRequests();
        }
        loadNotifications();
    }, 30000);
});