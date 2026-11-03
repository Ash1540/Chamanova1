const API_URL = 'https://chamanova.onrender.com/api';
let token = localStorage.getItem('chamanova_token');
let currentUser = null;

if (token) { loadApp(); }

function showToast(msg, type) {
    var c = document.getElementById('toastContainer');
    var t = document.createElement('div');
    t.className = 'toast ' + type;
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(function () { t.remove(); }, 3000);
}

// Auth
function showRegister() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('registerPage').style.display = 'block';
}
function showLogin() {
    document.getElementById('registerPage').style.display = 'none';
    document.getElementById('loginPage').style.display = 'block';
}

document.getElementById('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var email = document.getElementById('loginEmail').value;
    var password = document.getElementById('loginPassword').value;
    try {
        var res = await fetch(API_URL + '/auth/login', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email, password: password })
        });
        var data = await res.json();
        if (data.success) {
            token = data.token; currentUser = data.user;
            localStorage.setItem('chamanova_token', token);
            showToast('Login successful!', 'success');
            setTimeout(loadApp, 500);
        } else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Connection error', 'error'); }
});

document.getElementById('registerForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
        var res = await fetch(API_URL + '/auth/register', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: document.getElementById('regName').value,
                email: document.getElementById('regEmail').value,
                password: document.getElementById('regPassword').value
            })
        });
        var data = await res.json();
        if (data.success) { showToast('Registered! Please login.', 'success'); setTimeout(showLogin, 1500); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Connection error', 'error'); }
});

function logout() {
    localStorage.removeItem('chamanova_token');
    token = null; currentUser = null;
    document.getElementById('appPage').style.display = 'none';
    document.getElementById('authPage').style.display = 'flex';
}

// Load App
async function loadApp() {
    document.getElementById('authPage').style.display = 'none';
    document.getElementById('appPage').style.display = 'flex';
    try {
        var res = await fetch(API_URL + '/auth/me', { headers: { 'Authorization': 'Bearer ' + token } });
        var data = await res.json();
        if (data.success) {
            currentUser = data.user;
            document.getElementById('userName').textContent = currentUser.name;
            document.getElementById('userRole').textContent = currentUser.role;
            if (currentUser.role === 'admin') {
                document.getElementById('nav-audit').style.display = 'flex';
            }
        }
    } catch (err) { logout(); return; }
    loadDashboardStats();
    loadMembers();
    loadContributions();
    loadLoans();
}

// PAGE SWITCHING
function switchPage(page) {
    // Hide all sections
    var sections = document.querySelectorAll('.section');
    for (var i = 0; i < sections.length; i++) {
        sections[i].style.display = 'none';
        sections[i].classList.remove('active');
    }

    // Remove active from all nav links
    var navs = document.querySelectorAll('.sidebar-nav a');
    for (var j = 0; j < navs.length; j++) {
        navs[j].classList.remove('active');
    }

    // Show the selected section
    var section = document.getElementById('page-' + page);
    if (section) {
        section.style.display = 'block';
        section.classList.add('active');
    }

    // Highlight nav
    var nav = document.getElementById('nav-' + page);
    if (nav) { nav.classList.add('active'); }

    // Update page title
    var titles = {
        'dashboard': 'Dashboard',
        'members': 'Members',
        'contributions': 'Contributions',
        'loans': 'Loans',
        'reports': 'Reports',
        'audit': 'Audit Logs',
        'profile': 'My Profile'
    };
    document.getElementById('pageTitle').textContent = titles[page] || page;

    // Load data
    if (page === 'members') { loadMembers(); }
    if (page === 'loans') { loadLoans(); }
    if (page === 'contributions') { loadContributions(); }
    if (page === 'dashboard') { loadDashboardStats(); }
    if (page === 'audit') { loadAuditLogs(); }
    if (page === 'profile') { loadProfile(); }
}
// Dashboard
async function loadDashboardStats() {
    try {
        var mRes = await fetch(API_URL + '/members', { headers: { 'Authorization': 'Bearer ' + token } });
        var mData = await mRes.json();
        if (mData.success) { document.getElementById('totalMembers').textContent = mData.count; }

        var cRes = await fetch(API_URL + '/contributions/summary', { headers: { 'Authorization': 'Bearer ' + token } });
        var cData = await cRes.json();
        if (cData.success) { document.getElementById('totalContributions').textContent = 'KES ' + Number(cData.summary.total_amount).toLocaleString(); }

        var lRes = await fetch(API_URL + '/loans/summary', { headers: { 'Authorization': 'Bearer ' + token } });
        var lData = await lRes.json();
        if (lData.success) {
            document.getElementById('totalLoans').textContent = 'KES ' + Number(lData.summary.total_amount).toLocaleString();
            document.getElementById('outstandingLoans').textContent = 'KES ' + Number(lData.summary.total_outstanding).toLocaleString();
        }
    } catch (err) { console.error(err); }
}

// Members
var allMembers = [];
async function loadMembers() {
    try {
        var res = await fetch(API_URL + '/members', { headers: { 'Authorization': 'Bearer ' + token } });
        var data = await res.json();
        if (data.success) { allMembers = data.members; renderMembers(allMembers); }
    } catch (err) { console.error(err); }
}
function renderMembers(members) {
    var tb = document.querySelector('#membersTable tbody');
    tb.innerHTML = '';
    for (var i = 0; i < members.length; i++) {
        var m = members[i];
        tb.innerHTML += '<tr class="clickable-row" onclick="showMemberDetail(' + m.id + ')"><td>' + m.name + '</td><td>' + m.email + '</td><td>' + m.phone + '</td><td><span class="badge ' + (m.status === 'active' ? 'badge-success' : 'badge-danger') + '">' + m.status + '</span></td></tr>';
    }
}
function searchMembers() {
    var q = document.getElementById('memberSearch').value.toLowerCase();
    var filtered = allMembers.filter(function (m) { return m.name.toLowerCase().indexOf(q) > -1 || m.email.toLowerCase().indexOf(q) > -1 || m.phone.indexOf(q) > -1; });
    renderMembers(filtered);
}
function filterMembersByStatus() {
    var s = document.getElementById('memberFilter').value;
    if (!s) { renderMembers(allMembers); return; }
    renderMembers(allMembers.filter(function (m) { return m.status === s; }));
}
function showAddMemberForm() { document.getElementById('addMemberModal').classList.add('show'); }
function closeAddMember() { document.getElementById('addMemberModal').classList.remove('show'); }
document.getElementById('memberForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
        var res = await fetch(API_URL + '/members', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({
                userId: parseInt(document.getElementById('memberUserId').value),
                phone: document.getElementById('memberPhone').value,
                nationalId: document.getElementById('memberNationalId').value,
                joinDate: document.getElementById('memberJoinDate').value
            })
        });
        var data = await res.json();
        if (data.success) { showToast('Member added!', 'success'); closeAddMember(); loadMembers(); loadDashboardStats(); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Error', 'error'); }
});
async function showMemberDetail(id) {
    try {
        var mRes = await fetch(API_URL + '/members/' + id, { headers: { 'Authorization': 'Bearer ' + token } });
        var mData = await mRes.json();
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

// Contributions
async function loadContributions() {
    try {
        var res = await fetch(API_URL + '/contributions', { headers: { 'Authorization': 'Bearer ' + token } });
        var data = await res.json();
        if (data.success) {
            var tb = document.querySelector('#contributionsTable tbody'); tb.innerHTML = '';
            for (var i = 0; i < data.contributions.length; i++) {
                var c = data.contributions[i];
                tb.innerHTML += '<tr><td>' + (c.member_name || 'N/A') + '</td><td>KES ' + Number(c.amount).toLocaleString() + '</td><td>' + (c.payment_method || 'cash') + '</td><td>' + new Date(c.contribution_date).toLocaleDateString() + '</td></tr>';
            }
        }
    } catch (err) { console.error(err); }
}
function showAddContributionForm() { document.getElementById('addContributionModal').classList.add('show'); }
function closeAddContribution() { document.getElementById('addContributionModal').classList.remove('show'); }
document.getElementById('contributionForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
        var res = await fetch(API_URL + '/contributions', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({
                memberId: parseInt(document.getElementById('contribMemberId').value),
                amount: parseFloat(document.getElementById('contribAmount').value),
                contributionDate: document.getElementById('contribDate').value
            })
        });
        var data = await res.json();
        if (data.success) { showToast('Contribution recorded!', 'success'); closeAddContribution(); loadContributions(); loadDashboardStats(); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Error', 'error'); }
});

// M-Pesa
function showMpesaContributionForm() { document.getElementById('mpesaModal').classList.add('show'); }
function closeMpesa() { document.getElementById('mpesaModal').classList.remove('show'); }
document.getElementById('mpesaContribForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
        var res = await fetch(API_URL + '/mpesa/contribute', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({
                memberId: parseInt(document.getElementById('mpesaMemberId').value),
                amount: parseFloat(document.getElementById('mpesaAmount').value),
                phone: document.getElementById('mpesaPhone').value
            })
        });
        var data = await res.json();
        if (data.success) { showToast('M-Pesa prompt sent!', 'success'); closeMpesa(); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Error', 'error'); }
});

// Loans
async function loadLoans() {
    try {
        var res = await fetch(API_URL + '/loans', { headers: { 'Authorization': 'Bearer ' + token } });
        var data = await res.json();
        if (data.success) {
            var tb = document.querySelector('#loansTable tbody'); tb.innerHTML = '';
            for (var i = 0; i < data.loans.length; i++) {
                var l = data.loans[i];
                var actions = '';
                if (l.status === 'active') { actions += '<button class="btn btn-sm btn-success" onclick="showRepayForm(' + l.id + ',' + l.balance + ')">Repay</button> '; }
                if (l.status === 'pending' && currentUser && currentUser.role === 'admin') { actions += '<button class="btn btn-sm btn-primary" onclick="approveLoan(' + l.id + ')">Approve</button>'; }
                tb.innerHTML += '<tr><td>' + (l.member_name || 'N/A') + '</td><td>KES ' + Number(l.amount).toLocaleString() + '</td><td><span class="badge badge-' + (l.status === 'active' ? 'warning' : l.status === 'paid' ? 'success' : 'info') + '">' + l.status + '</span></td><td>KES ' + Number(l.balance || l.total_amount).toLocaleString() + '</td><td>' + actions + '</td></tr>';
            }
        }
    } catch (err) { console.error(err); }
}
function showApplyLoanForm() { document.getElementById('applyLoanModal').classList.add('show'); }
function closeApplyLoan() { document.getElementById('applyLoanModal').classList.remove('show'); }
document.getElementById('loanForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
        var res = await fetch(API_URL + '/loans', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({
                memberId: parseInt(document.getElementById('loanMemberId').value),
                amount: parseFloat(document.getElementById('loanAmount').value),
                interestRate: parseFloat(document.getElementById('loanInterest').value)
            })
        });
        var data = await res.json();
        if (data.success) { showToast('Loan submitted!', 'success'); closeApplyLoan(); loadLoans(); loadDashboardStats(); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Error', 'error'); }
});
async function approveLoan(id) {
    var issueDate = new Date().toISOString().split('T')[0];
    var dueDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    try {
        var res = await fetch(API_URL + '/loans/' + id + '/status', {
            method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({ status: 'approved', issueDate: issueDate, dueDate: dueDate })
        });
        var data = await res.json();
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
        var res = await fetch(API_URL + '/loans/' + document.getElementById('repayLoanId').value + '/repay', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({
                amount: parseFloat(document.getElementById('repayAmount').value),
                repaymentDate: document.getElementById('repayDate').value
            })
        });
        var data = await res.json();
        if (data.success) { showToast('Repayment recorded!', 'success'); closeRepay(); loadLoans(); loadDashboardStats(); }
        else { showToast(data.message, 'error'); }
    } catch (err) { showToast('Error', 'error'); }
});

// Reports
async function loadReport(type) {
    var endpoints = { contributions: '/reports/member-contributions', loans: '/reports/loan-status', financial: '/reports/financial-summary', transactions: '/reports/transactions' };
    try {
        var res = await fetch(API_URL + endpoints[type], { headers: { 'Authorization': 'Bearer ' + token } });
        var data = await res.json();
        if (data.success) {
            var tb = document.querySelector('#reportTable tbody'); tb.innerHTML = '';
            if (type === 'financial' && data.summary) {
                document.getElementById('reportTitle').textContent = 'Financial Summary';
                tb.innerHTML = '<tr><td>Total Contributions</td><td>KES ' + Number(data.summary.total_contributions).toLocaleString() + '</td></tr><tr><td>Total Loans</td><td>KES ' + Number(data.summary.total_loans_disbursed).toLocaleString() + '</td></tr><tr><td>Total Repayments</td><td>KES ' + Number(data.summary.total_repayments).toLocaleString() + '</td></tr><tr><td>Outstanding</td><td>KES ' + Number(data.summary.outstanding_loans).toLocaleString() + '</td></tr>';
            }
            switchPage('reports');
        }
    } catch (err) { showToast('Error', 'error'); }
}
function exportReport() {
    var table = document.getElementById('reportTable');
    var csv = '';
    var rows = table.querySelectorAll('tr');
    for (var i = 0; i < rows.length; i++) {
        var cols = rows[i].querySelectorAll('th, td');
        var rowData = [];
        for (var j = 0; j < cols.length; j++) { rowData.push('"' + cols[j].textContent + '"'); }
        csv += rowData.join(',') + '\n';
    }
    var blob = new Blob([csv], { type: 'text/csv' });
    var a = document.createElement('a');
    a.href = window.URL.createObjectURL(blob);
    a.download = 'chamanova_report.csv';
    a.click();
    showToast('Report downloaded!', 'success');
}

// Profile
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
    if (document.getElementById('newPassword').value !== document.getElementById('confirmPassword').value) { showToast('Passwords do not match', 'error'); return; }
    showToast('Password change requires API endpoint', 'info');
});

// Audit
async function loadAuditLogs() {
    try {
        var res = await fetch(API_URL + '/audit-logs', { headers: { 'Authorization': 'Bearer ' + token } });
        var data = await res.json();
        if (data.success) {
            var tb = document.querySelector('#auditTable tbody'); tb.innerHTML = '';
            for (var i = 0; i < data.logs.length; i++) {
                var log = data.logs[i];
                tb.innerHTML += '<tr><td>' + (log.user_name || 'N/A') + '</td><td>' + log.action + '</td><td>' + (log.description || '') + '</td><td>' + new Date(log.timestamp).toLocaleString() + '</td></tr>';
            }
        }
    } catch (err) { console.error(err); }
}

// Close modals
window.onclick = function (event) {
    if (event.target.classList.contains('modal-overlay')) { event.target.classList.remove('show'); }
};
