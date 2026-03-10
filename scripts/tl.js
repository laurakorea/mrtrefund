import { getHistory, getUsers, addUser, deleteUser, logout, checkAuth } from './common.js';

console.log('tl.js loading...');
const session = checkAuth('TL');
const userNameDisplay = document.getElementById('user-name');
userNameDisplay.textContent = `${session.name} 님`;

// Section Elements
const refundsSection = document.getElementById('refunds-section');
const usersSection = document.getElementById('users-section');
const navRefunds = document.getElementById('nav-refunds');
const navUsers = document.getElementById('nav-users');

// History Table Elements
const historyList = document.getElementById('history-list');
const filterSearch = document.getElementById('filter-search');
const emptyState = document.getElementById('empty-state');
const historyTable = document.getElementById('history-table');

// User Management Elements
const userList = document.getElementById('user-list');
const addUserFormContainer = document.getElementById('add-user-form-container');
const addUserForm = document.getElementById('add-user-form');
const btnAddUserToggle = document.getElementById('btn-add-user-toggle');
const btnCancelUser = document.getElementById('btn-cancel-user');

/**
 * Switch Navigation Sections
 */
function showSection(section) {
    if (section === 'refunds') {
        refundsSection.classList.remove('hidden');
        usersSection.classList.add('hidden');
        navRefunds.classList.add('active');
        navUsers.classList.remove('active');
        renderHistory();
    } else {
        refundsSection.classList.add('hidden');
        usersSection.classList.remove('hidden');
        navRefunds.classList.remove('active');
        navUsers.classList.add('active');
        renderUsers();
    }
}

navRefunds.addEventListener('click', (e) => { e.preventDefault(); showSection('refunds'); });
navUsers.addEventListener('click', (e) => { e.preventDefault(); showSection('users'); });

/**
 * Render Full History from Supabase (Admin View)
 */
async function renderHistory() {
    historyList.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 60px;"><span class="loading-spinner"></span> 데이터를 불러오는 중...</td></tr>';

    const rawData = await getHistory(); // Fetch all
    const searchTerm = filterSearch.value.toLowerCase();

    const filtered = rawData.filter(item => {
        const userInfo = item.users || {};
        return item.mrt_order_id.toLowerCase().includes(searchTerm) ||
            item.coupon_code.toLowerCase().includes(searchTerm) ||
            (userInfo.name && userInfo.name.toLowerCase().includes(searchTerm)) ||
            (userInfo.email && userInfo.email.toLowerCase().includes(searchTerm));
    });

    if (filtered.length === 0) {
        historyList.innerHTML = '';
        emptyState.classList.remove('hidden');
        historyTable.classList.add('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    historyTable.classList.remove('hidden');

    historyList.innerHTML = filtered.map(item => {
        const userInfo = item.users || { name: '삭제된 유저', email: '-' };
        return `
            <tr style="animation: fadeIn 0.4s ease-out;">
                <td style="color: var(--apple-text-secondary); width: 140px;">${new Date(item.created_at).toLocaleString()}</td>
                <td style="font-weight: 600;">${item.mrt_order_id}</td>
                <td>
                    <span style="font-weight:500;">${userInfo.name}</span>
                    <span style="display:block; font-size:12px; color:var(--apple-text-secondary);">${userInfo.email}</span>
                </td>
                <td>
                    ${item.refund_reason}
                    ${item.extra_reason ? `<span style="display:block; font-size:12px; color:var(--apple-text-secondary);">(${item.extra_reason})</span>` : ''}
                </td>
                <td style="font-family: monospace;">${item.coupon_code}</td>
                <td><span class="status-badge" style="background: rgba(52, 199, 89, 0.1); color: #1a7f33; padding: 2px 8px; border-radius: 4px; font-size: 13px;">${item.validation_status}</span></td>
            </tr>
        `;
    }).join('');
}

/**
 * Render User List (User Management)
 */
async function renderUsers() {
    userList.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 40px;"><span class="loading-spinner"></span></td></tr>';

    const users = await getUsers();

    if (users.length === 0) {
        userList.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 40px; color:var(--apple-text-secondary);">등록된 유저가 없습니다.</td></tr>';
        return;
    }

    userList.innerHTML = users.map(user => `
        <tr style="animation: fadeIn 0.4s ease-out;">
            <td>
                <span style="background: ${user.role === 'TL' ? 'rgba(0, 122, 255, 0.1)' : 'rgba(52, 199, 89, 0.1)'}; 
                color: ${user.role === 'TL' ? 'var(--apple-blue)' : '#1a7f33'}; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600;">
                    ${user.role}
                </span>
            </td>
            <td style="font-weight: 600;">${user.name}</td>
            <td>${user.email}</td>
            <td style="font-family: monospace; color: var(--apple-text-secondary);">${user.access_code}</td>
            <td style="font-size: 13px; color: var(--apple-text-secondary);">${new Date(user.created_at).toLocaleDateString()}</td>
            <td>
                <button class="btn btn-secondary btn-delete-user" data-id="${user.id}" style="padding: 6px 12px; font-size: 12px; color: var(--error-red); border-color: rgba(255, 59, 48, 0.2);">
                    삭제
                </button>
            </td>
        </tr>
    `).join('');

    // Attach Delete Action
    document.querySelectorAll('.btn-delete-user').forEach(btn => {
        btn.addEventListener('click', async () => {
            const userId = btn.getAttribute('data-id');
            if (userId === session.id) {
                alert('본인 계정은 삭제할 수 없습니다.');
                return;
            }
            if (confirm('정말로 이 계정을 삭제하시겠습니까? 관련 신청 내역도 모두 삭제됩니다.')) {
                try {
                    await deleteUser(userId);
                    renderUsers();
                } catch (err) {
                    alert('삭제 중 오류 발생');
                }
            }
        });
    });
}

/**
 * Handle Add User Form
 */
btnAddUserToggle.addEventListener('click', () => {
    addUserFormContainer.classList.toggle('hidden');
    btnAddUserToggle.textContent = addUserFormContainer.classList.contains('hidden') ? '새 계정 추가' : '닫기';
    lucide.createIcons();
});

btnCancelUser.addEventListener('click', () => {
    addUserFormContainer.classList.add('hidden');
    btnAddUserToggle.textContent = '새 계정 추가';
    lucide.createIcons();
    addUserForm.reset();
});

addUserForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById('btn-save-user');
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<span class="loading-spinner"></span>';

    const userData = {
        email: document.getElementById('new-user-email').value.trim(),
        name: document.getElementById('new-user-name').value.trim(),
        role: document.getElementById('new-user-role').value,
        access_code: document.getElementById('new-user-code').value.trim()
    };

    try {
        await addUser(userData);
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        addUserForm.reset();
        addUserFormContainer.classList.add('hidden');
        btnAddUserToggle.textContent = '새 계정 추가';
        renderUsers();
    } catch (err) {
        alert('계정 생성 실패: ' + err.message);
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = '계정 생성';
    }
});

// Initial Load
filterSearch.addEventListener('input', renderHistory);
document.getElementById('btn-logout').addEventListener('click', logout);
document.getElementById('btn-export-excel').addEventListener('click', async () => {
    const data = await getHistory();
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "TL_Full_History");
    XLSX.writeFile(wb, `TL_Refund_Master_Data_${new Date().toISOString().split('T')[0]}.xlsx`);
});

// Run
renderHistory();
