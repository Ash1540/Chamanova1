const API_URL = '/api';
let token = localStorage.getItem('chamanova_token');
let currentUser = null;
let charts = {};

if (token) loadApp();

// ============ TOAST ============
function showToast(msg, type) {
    const c = document.getElementById('toastContainer');
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(() => t.remove(), 4000);
}

// ============ AUTH ============
function showRegister() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('registerPage').style.display = 'block';
}
function showLogin() {
    document.getElementById('registerPage').style.display = 'none';
    document.getElementById('loginPage').style.display = 'block';
}

function toggleChamaFields() {
    const action = document.getElementById('regAction').value;
    document.getElementById('createChamaField').style.display = action === 'create' ? 'block' : 'none';
    document.getElementById('joinChamaField').style.display = action === 'join' ? 'block' : 'none';
}

document.getElementById('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    try {
        const res = await fetch(API_URL + '/auth/login', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (data.success) {
            token = data.token;
            currentUser = data.user;
            localStorage.setItem('chamanova_token', token);
            showToast('Login successful!', 'success');
            setTimeout(loadApp, 500);
        } else {
            showToast(data.message, 'error');
        }
    } catch (err) { showToast('Connection error', 'error'); }
});

document.getElementById('registerForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const action = document.getElementById('regAction').value;

    if (!action) return showToast('Please choose to create or join a chama', 'error');

    const body = { name, email, password };

    if (action === 'create') {
        const chamaName = document.getElementById('regChamaName').value.trim();
        if (!chamaName) return showToast('Please enter a chama name', 'error');
        body.chamaName = chamaName;
    } else if (action === 'join') {
        const inviteCode = document.getElementById('regInviteCode').value.trim().toUpperCase();
        if (!inviteCode) return showToast('Please enter an invite code', 'error');
        body.inviteCode = inviteCode;
    }

    try {
        const res = await fetch(API_URL + '/auth/register', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const data = await res.json();
        if (data.success) {
            if (data.chama && data.chama.invite_code) {
                showToast('Chama created! Invite code: ' + data.chama.invite_code, 'success');
            } else {
                showToast('Joined chama successfully!', 'success');
            }
            setTimeout(showLogin, 3000);
        } else {
            showToast(data.message, 'error');
        }
    } catch (err) { showToast('Connection error', 'error'); }
});

function logout() {
    localStorage.removeItem('chamanova_token');
    token = null;
    currentUser = null;
    document.getElementById('appPage').style.display = 'none';
    document.getElementById('authPage').style.display = 'flex';
}

// ============ APP LOAD ============
async function loadApp() {
    document.getElementById('authPage').style.display = 'none';
    document.getElementById('appPage').style.display = 'flex';
    try {
        const res = await fetch(API_URL + '/auth/me', { headers: { 'Authorization': 'Bearer ' + token } });
        const data = await res.json();
        if (data.success) {
            currentUser = data.user;
            document.getElementById('userName').textContent = currentUser.name;
            document.getElementById('userRole').textContent = currentUser.role;

            if (currentUser.chama_id) {
                try {
                    const cRes = await fetch(API_URL + '/chamas/my', { headers: { 'Authorization': 'Bearer ' + token } });
                    const cData = await cRes.json();
                    if (cData.success) {
                        document.getElementById('chamaNameDisplay').textContent = cData.chama.name;
                        if (currentUser.role === 'admin') {
                            document.getElementById('chamaNameDisplay').title = 'Invite Code: ' + cData.chama.invite_code;
                        }
                    }
                } catch (e) { console.error(e); }
            }

            if (currentUser.role === 'admin') {
                document.getElementById('nav-audit').style.display = 'flex';
            }
        } else {
            logout();
            return;
        }
    } catch (err) {
        logout();
        return;
    }
    loadDashboardStats();
    loadMembers();
    loadContributions();
    loadLoans();
    populateMemberDropdown();
}

// ============ PAGE SWITCHING ============
function switchPage(page) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));

    const section = document.getElementById('page-' + page);
    if (section) section.classList.add('active');

    const nav = document.getElementById('nav-' + page);
    if (nav) nav.classList.add('active');

    if (page === 'members') loadMembers();
    if (page === 'loans') loadLoans();
    if (page === 'contributions') loadContributions();
    if (page === 'dashboard') loadDashboardStats();
    if (page === 'audit') loadAuditLogs();
    if (page === 'profile') loadProfile();
    if (page === 'reports') populateMemberDropdown();
}

// ============ DASHBOARD ============
async function loadDashboardStats() {
    try {
        const mRes = await fetch(API_URL + '/members', { headers: { 'Authorization': 'Bearer ' + token } });
        const mData = await mRes.json();
        if (mData.success) document.getElementById('totalMembers').textContent = mData.count;

        const cRes = await fetch(API_URL + '/contributions/summary', { headers: { 'Authorization': 'Bearer ' + token } });
        const cData = await cRes.json();
        if (cData.success) document.getElementById('totalContributions').textContent = 'KES ' + Number(cData.summary.total_amount).toLocaleString();

        const lRes = await fetch(API_URL + '/loans/summary', { headers: { 'Authorization': 'Bearer ' + token } });
        const lData = await lRes.json();
        if (lData.success) {
            document.getElementById('totalLoans').textContent = 'KES ' + Number(lData.summary.total_amount).toLocaleString();
            document.getElementById('outstandingLoans').textContent = 'KES ' + Number(lData.summary.total_outstanding).toLocaleString();
        }

        const rRes = await fetch(API_URL + '/contributions', { headers: { 'Authorization': 'Bearer ' + token } });
        const rData = await rRes.json();
        if (rData.success) {
            const tb = document.querySelector('#recentContributions tbody');
            tb.innerHTML = '';
            rData.contributions.slice(0, 5).forEach(c => {
                tb.innerHTML += '<tr><td>' + (c.member_name || 'N/A') + '</td><td>KES ' + Number(c.amount).toLocaleString() + '</td><td>' + new Date(c.contribution_date).toLocaleDateString() + '</td></tr>';
            });
        }
    } catch (err) { console.error(err); }
}

// ============ MEMBERS ============
let allMembers = [];
async function loadMembers() {
    try {
        const res = await fetch(API_URL + '/members', { headers: { 'Authorization': 'Bearer ' + token } });
        const data = await res.json();
        if (data.success) { allMembers = data.members; renderMembers(allMembers); }
    } catch (err) { console.error(err); }
}
function renderMembers(members) {
    const tb = document.querySelector('#membersTable tbody');
    tb.innerHTML = '';
    members.forEach(m => {
        tb.innerHTML += '<tr class="clickable-row" onclick="showMemberDetail(' + m.id + ')"><td>' + m.name + '</td><td>' + m.email + '</td><td>' + m.phone + '</td><td><span class="badge ' + (m.status === 'active' ? 'badge-success' : 'badge-danger') + '">' + m.status + '</span></td></tr>';
    });
}
function searchMembers() {
    const q = document.getElementById('memberSearch').value.toLowerCase();
    renderMembers(allMembers.filter(m => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) || m.phone.includes(q)));
}
function filterMembersByStatus() {
    const s = document.getElementById('memberFilter').value;
    if (!s) return renderMembers(allMembers);
    renderMembers(allMembers.filter(m => m.status === s));
}
function showAddMemberForm() { document.getElementById('addMemberModal').classList.add('show'); }
function closeAddMember() { document.getElementById('addMemberModal').classList.remove('show'); }

document.getElementById('memberForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
        const res = await fetch(API_URL + '/members', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({
                userId: parseInt(document.getElementById('memberUserId').value),
                phone: document.getElementById('memberPhone').value,
                nationalId: document.getElementById('memberNationalId').value,
                joinDate: document.getElementById('memberJoinDate').value
            })
        });
        const data = await res.json();
        if (data.success) { showToast('Member added!', 'success'); closeAddMember(); loadMembers(); loadDashboardStats(); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Error', 'error'); }
});

async function showMemberDetail(id) {
    try {
        const mRes = await fetch(API_URL + '/members/' + id, { headers: { 'Authorization': 'Bearer ' + token } });
        const mData = await mRes.json();
        if (mData.success) {
            document.getElementById('detailName').textContent = mData.member.name;
            document.getElementById('detailEmail').textContent = mData.member.email;
            document.getElementById('detailPhone').textContent = mData.member.phone;
            document.getElementById('detailNationalId').textContent = mData.member.national_id;
            document.getElementById('detailJoinDate').textContent = new Date(mData.member.join_date).toLocaleDateString();
            document.getElementById('detailStatus').innerHTML = '<span class="badge ' + (mData.member.status === 'active' ? 'badge-success' : 'badge-danger') + '">' + mData.member.status + '</span>';
            document.getElementById('memberDetailModal').classList.add('show');
        }
    } catch (err) { showToast('Error', 'error'); }
}
function closeMemberDetail() { document.getElementById('memberDetailModal').classList.remove('show'); }

// ============ CONTRIBUTIONS ============
async function loadContributions() {
    try {
        const res = await fetch(API_URL + '/contributions', { headers: { 'Authorization': 'Bearer ' + token } });
        const data = await res.json();
        if (data.success) {
            const tb = document.querySelector('#contributionsTable tbody');
            tb.innerHTML = '';
            data.contributions.forEach(c => {
                tb.innerHTML += '<tr><td>' + (c.member_name || 'N/A') + '</td><td>KES ' + Number(c.amount).toLocaleString() + '</td><td>' + (c.payment_method || 'cash') + '</td><td>' + new Date(c.contribution_date).toLocaleDateString() + '</td></tr>';
            });
        }
    } catch (err) { console.error(err); }
}
function showAddContributionForm() { document.getElementById('addContributionModal').classList.add('show'); }
function closeAddContribution() { document.getElementById('addContributionModal').classList.remove('show'); }

document.getElementById('contributionForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
        const res = await fetch(API_URL + '/contributions', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({
                memberId: parseInt(document.getElementById('contribMemberId').value),
                amount: parseFloat(document.getElementById('contribAmount').value),
                contributionDate: document.getElementById('contribDate').value
            })
        });
        const data = await res.json();
        if (data.success) { showToast('Contribution recorded!', 'success'); closeAddContribution(); loadContributions(); loadDashboardStats(); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Error', 'error'); }
});

// ============ M-PESA ============
function showMpesaContributionForm() { document.getElementById('mpesaModal').classList.add('show'); }
function closeMpesa() { document.getElementById('mpesaModal').classList.remove('show'); }

document.getElementById('mpesaContribForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
        const res = await fetch(API_URL + '/mpesa/contribute', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({
                memberId: parseInt(document.getElementById('mpesaMemberId').value),
                amount: parseFloat(document.getElementById('mpesaAmount').value),
                phone: document.getElementById('mpesaPhone').value
            })
        });
        const data = await res.json();
        if (data.success) { showToast('M-Pesa prompt sent!', 'success'); closeMpesa(); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Error', 'error'); }
});

// ============ LOANS ============
async function loadLoans() {
    try {
        const res = await fetch(API_URL + '/loans', { headers: { 'Authorization': 'Bearer ' + token } });
        const data = await res.json();
        if (data.success) {
            const tb = document.querySelector('#loansTable tbody');
            tb.innerHTML = '';
            data.loans.forEach(l => {
                let actions = '';
                if (l.status === 'active') actions += '<button class="btn btn-sm btn-success" onclick="showRepayForm(' + l.id + ',' + l.balance + ')">Repay</button>';
                if (l.status === 'pending' && currentUser && currentUser.role === 'admin') actions += '<button class="btn btn-sm btn-primary" onclick="approveLoan(' + l.id + ')">Approve</button>';
                tb.innerHTML += '<tr><td>' + (l.member_name || 'N/A') + '</td><td>KES ' + Number(l.amount).toLocaleString() + '</td><td><span class="badge badge-' + (l.status === 'active' ? 'warning' : l.status === 'paid' ? 'success' : 'info') + '">' + l.status + '</span></td><td>KES ' + Number(l.balance || l.total_amount).toLocaleString() + '</td><td>' + actions + '</td></tr>';
            });
        }
    } catch (err) { console.error(err); }
}
function showApplyLoanForm() { document.getElementById('applyLoanModal').classList.add('show'); }
function closeApplyLoan() { document.getElementById('applyLoanModal').classList.remove('show'); }

document.getElementById('loanForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
        const res = await fetch(API_URL + '/loans', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({
                memberId: parseInt(document.getElementById('loanMemberId').value),
                amount: parseFloat(document.getElementById('loanAmount').value),
                interestRate: parseFloat(document.getElementById('loanInterest').value)
            })
        });
        const data = await res.json();
        if (data.success) { showToast('Loan submitted!', 'success'); closeApplyLoan(); loadLoans(); loadDashboardStats(); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Error', 'error'); }
});

async function approveLoan(id) {
    const issueDate = new Date().toISOString().split('T')[0];
    const dueDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    try {
        const res = await fetch(API_URL + '/loans/' + id + '/status', {
            method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({ status: 'approved', issueDate, dueDate })
        });
        const data = await res.json();
        if (data.success) { showToast('Loan approved!', 'success'); loadLoans(); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Error', 'error'); }
}

function showRepayForm(id, balance) {
    document.getElementById('repayLoanId').value = id;
    document.getElementById('repayBalance').textContent = 'KES ' + Number(balance).toLocaleString();
    document.getElementById('repayModal').classList.add('show');
}
function closeRepay() { document.getElementById('repayModal').classList.remove('show'); }

document.getElementById('repayForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
        const res = await fetch(API_URL + '/loans/' + document.getElementById('repayLoanId').value + '/repay', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({
                amount: parseFloat(document.getElementById('repayAmount').value),
                repaymentDate: document.getElementById('repayDate').value
            })
        });
        const data = await res.json();
        if (data.success) { showToast('Repayment recorded!', 'success'); closeRepay(); loadLoans(); loadDashboardStats(); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Error', 'error'); }
});

// ============ REPORTS - GROUP ============
async function loadGroupReport() {
    document.getElementById('groupReportSection').style.display = 'block';
    document.getElementById('memberReportSection').style.display = 'none';

    try {
        const res = await fetch(API_URL + '/reports/group', { headers: { 'Authorization': 'Bearer ' + token } });
        const data = await res.json();
        if (!data.success) return showToast('Error loading report', 'error');

        document.getElementById('reportSummary').innerHTML = `
            <div class="stat-card"><div class="icon">💰</div><h3>Total Contributions</h3><p>KES ${Number(data.summary.total_contributions).toLocaleString()}</p></div>
            <div class="stat-card"><div class="icon">🏦</div><h3>Total Loans</h3><p>KES ${Number(data.summary.total_loans).toLocaleString()}</p></div>
            <div class="stat-card"><div class="icon">✅</div><h3>Total Repayments</h3><p>KES ${Number(data.summary.total_repayments).toLocaleString()}</p></div>
            <div class="stat-card"><div class="icon">📉</div><h3>Outstanding</h3><p>KES ${Number(data.summary.outstanding).toLocaleString()}</p></div>
            <div class="stat-card"><div class="icon">👥</div><h3>Active Members</h3><p>${data.summary.active_members}</p></div>
        `;

        Object.values(charts).forEach(c => { try { c.destroy(); } catch (e) { } });
        charts = {};

        charts.contributions = new Chart(document.getElementById('contributionsChart'), {
            type: 'line',
            data: {
                labels: data.monthlyContributions.map(r => r.month),
                datasets: [{ label: 'Contributions (KES)', data: data.monthlyContributions.map(r => Number(r.total)), borderColor: '#4299e1', backgroundColor: 'rgba(66,153,225,0.1)', fill: true, tension: 0.3 }]
            }
        });

        charts.loans = new Chart(document.getElementById('loansChart'), {
            type: 'bar',
            data: {
                labels: data.monthlyLoans.map(r => r.month),
                datasets: [{ label: 'Loans (KES)', data: data.monthlyLoans.map(r => Number(r.total)), backgroundColor: '#48bb78' }]
            }
        });

        charts.loanStatus = new Chart(document.getElementById('loanStatusChart'), {
            type: 'doughnut',
            data: {
                labels: data.loanStatus.map(r => r.status),
                datasets: [{ data: data.loanStatus.map(r => r.count), backgroundColor: ['#fefcbf', '#bee3f8', '#fed7d7', '#c6f6d5', '#e2e8f0'] }]
            }
        });

        charts.topContributors = new Chart(document.getElementById('topContributorsChart'), {
            type: 'bar',
            data: {
                labels: data.topContributors.map(r => r.name),
                datasets: [{ label: 'Total (KES)', data: data.topContributors.map(r => Number(r.total)), backgroundColor: '#4299e1' }]
            },
            options: { indexAxis: 'y' }
        });

    } catch (err) {
        console.error(err);
        showToast('Error loading group report', 'error');
    }
}

// ============ REPORTS - MEMBER ============
async function populateMemberDropdown() {
    try {
        const res = await fetch(API_URL + '/members', { headers: { 'Authorization': 'Bearer ' + token } });
        const data = await res.json();
        if (data.success) {
            const sel = document.getElementById('memberReportSelect');
            sel.innerHTML = '<option value="">Select Member for Individual Report</option>';
            data.members.forEach(m => {
                sel.innerHTML += `<option value="${m.id}">${m.name}</option>`;
            });
        }
    } catch (err) { console.error(err); }
}

async function loadMemberReport(memberId) {
    if (!memberId) return;
    document.getElementById('groupReportSection').style.display = 'none';
    document.getElementById('memberReportSection').style.display = 'block';

    try {
        const res = await fetch(API_URL + '/reports/member/' + memberId, { headers: { 'Authorization': 'Bearer ' + token } });
        const data = await res.json();
        if (!data.success) return showToast('Error', 'error');

        document.getElementById('memberReportName').textContent = data.member.name + ' — Individual Report';
        document.getElementById('memberReportSummary').innerHTML = `
            <div class="stat-card"><div class="icon">💰</div><h3>Contributions</h3><p>KES ${Number(data.totals.total_contributions).toLocaleString()}</p></div>
            <div class="stat-card"><div class="icon">🏦</div><h3>Loans Taken</h3><p>KES ${Number(data.totals.total_loans).toLocaleString()}</p></div>
            <div class="stat-card"><div class="icon">✅</div><h3>Repayments</h3><p>KES ${Number(data.totals.total_repayments).toLocaleString()}</p></div>
            <div class="stat-card"><div class="icon">📉</div><h3>Outstanding</h3><p>KES ${Number(data.totals.outstanding).toLocaleString()}</p></div>
        `;

        if (charts.memberContrib) charts.memberContrib.destroy();

        charts.memberContrib = new Chart(document.getElementById('memberContributionsChart'), {
            type: 'line',
            data: {
                labels: data.contributions.map(r => r.month),
                datasets: [{ label: 'Monthly Contributions (KES)', data: data.contributions.map(r => Number(r.total)), borderColor: '#4299e1', backgroundColor: 'rgba(66,153,225,0.1)', fill: true, tension: 0.3 }]
            }
        });

    } catch (err) {
        console.error(err);
        showToast('Error loading member report', 'error');
    }
}

// ============ TABULAR REPORTS ============
async function loadReport(type) {
    const endpoints = {
        contributions: '/reports/member-contributions',
        loans: '/reports/loan-status',
        financial: '/reports/financial-summary',
        transactions: '/reports/transactions'
    };
    try {
        const res = await fetch(API_URL + endpoints[type], { headers: { 'Authorization': 'Bearer ' + token } });
        const data = await res.json();
        if (data.success) {
            const tb = document.querySelector('#reportTable tbody');
            tb.innerHTML = '';
            if (type === 'financial' && data.summary) {
                document.getElementById('reportTitle').textContent = 'Financial Summary';
                tb.innerHTML = '<tr><td>Total Contributions</td><td>KES ' + Number(data.summary.total_contributions).toLocaleString() + '</td></tr><tr><td>Total Loans</td><td>KES ' + Number(data.summary.total_loans_disbursed).toLocaleString() + '</td></tr><tr><td>Total Repayments</td><td>KES ' + Number(data.summary.total_repayments).toLocaleString() + '</td></tr><tr><td>Outstanding</td><td>KES ' + Number(data.summary.outstanding_loans).toLocaleString() + '</td></tr>';
            }
        }
    } catch (err) { showToast('Error', 'error'); }
}

function exportReport() {
    const table = document.getElementById('reportTable');
    let csv = '';
    table.querySelectorAll('tr').forEach(row => {
        const cols = row.querySelectorAll('th, td');
        const rowData = [];
        cols.forEach(col => rowData.push('"' + col.textContent + '"'));
        csv += rowData.join(',') + '\n';
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = window.URL.createObjectURL(blob);
    a.download = 'chamanova_report.csv';
    a.click();
    showToast('Report downloaded!', 'success');
}

// ============ PROFILE ============
function loadProfile() {
    if (!currentUser) return;
    document.getElementById('profileName').textContent = currentUser.name || '';
    document.getElementById('profileEmail').textContent = currentUser.email || '';
    document.getElementById('profileRole').textContent = currentUser.role || '';
    document.getElementById('profileAvatar').textContent = (currentUser.name || 'U').charAt(0).toUpperCase();
    document.getElementById('profileNameInput').value = currentUser.name || '';
    document.getElementById('profileEmailInput').value = currentUser.email || '';
}
document.getElementById('profileForm').addEventListener('submit', function (e) { e.preventDefault(); showToast('Profile updated!', 'success'); });
document.getElementById('passwordForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (document.getElementById('newPassword').value !== document.getElementById('confirmPassword').value) {
        return showToast('Passwords do not match', 'error');
    }
    showToast('Password change requires API endpoint', 'info');
});

// ============ AUDIT ============
async function loadAuditLogs() {
    try {
        const res = await fetch(API_URL + '/audit-logs', { headers: { 'Authorization': 'Bearer ' + token } });
        const data = await res.json();
        if (data.success) {
            const tb = document.querySelector('#auditTable tbody');
            tb.innerHTML = '';
            data.logs.forEach(log => {
                tb.innerHTML += '<tr><td>' + (log.user_name || 'N/A') + '</td><td>' + log.action + '</td><td>' + (log.description || '') + '</td><td>' + new Date(log.timestamp).toLocaleString() + '</td></tr>';
            });
        }
    } catch (err) { console.error(err); }
}

// Close modals on outside click
window.onclick = function (event) {
    if (event.target.classList.contains('modal-overlay')) event.target.classList.remove('show');
};