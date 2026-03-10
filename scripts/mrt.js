import { mockCouponAPI, getHistory, saveRefund, logout, checkAuth } from './common.js';

console.log('mrt.js loading...');
const session = checkAuth('MRT');
const userNameDisplay = document.getElementById('user-name');
userNameDisplay.textContent = `${session.name} 님`;

const mrtRefundSection = document.getElementById('mrt-refund-section');
const historySection = document.getElementById('history-section');
const navCheck = document.getElementById('nav-refund-check');
const navHistory = document.getElementById('nav-refund-history');

// UI Elements for Steps
const refundForm = document.getElementById('refund-validation-form');
const step1 = document.getElementById('step-1');
const step2 = document.getElementById('step-2');
const stepDesc = document.getElementById('step-desc');
const alreadyUsedMsg = document.getElementById('already-used-msg');
const btnVerifyCoupon = document.getElementById('btn-verify-coupon');
const btnSpecialApply = document.getElementById('btn-special-apply');
const btnSubmitRefund = document.getElementById('btn-submit-refund');
const verificationResult = document.getElementById('verification-result');

// Form Fields
const couponInput = document.getElementById('coupon-code');
const refundReasonSelect = document.getElementById('refund-reason');
const extraReasonContainer = document.getElementById('extra-reason-container');
const extraReasonTextarea = document.getElementById('extra-reason');
const extraReasonLabel = document.getElementById('extra-reason-label');

/**
 * Switch between Viewport Sections
 */
async function showSection(section) {
    if (section === 'check') {
        mrtRefundSection.classList.remove('hidden');
        historySection.classList.add('hidden');
        navCheck.classList.add('active');
        navHistory.classList.remove('active');
    } else {
        mrtRefundSection.classList.add('hidden');
        historySection.classList.remove('hidden');
        navCheck.classList.remove('active');
        navHistory.classList.add('active');
        await renderHistory();
    }
}

navCheck.addEventListener('click', (e) => { e.preventDefault(); showSection('check'); });
navHistory.addEventListener('click', (e) => { e.preventDefault(); showSection('history'); });

/**
 * Reset Application Form State
 */
function resetForm() {
    refundForm.reset();
    step2.classList.add('hidden');
    alreadyUsedMsg.classList.add('hidden');
    verificationResult.classList.add('hidden');
    verificationResult.classList.remove('result-pass', 'result-fail');
    stepDesc.textContent = '투어라이브 쿠폰코드를 입력하여 검증을 시작해 주세요.';
    couponInput.disabled = false;
    btnVerifyCoupon.disabled = false;
    btnSubmitRefund.disabled = true;
}

/**
 * Step 1: Verification Logic
 */
btnVerifyCoupon.addEventListener('click', async () => {
    const code = couponInput.value.trim().toUpperCase();
    if (!code) return;

    btnVerifyCoupon.disabled = true;
    btnVerifyCoupon.innerHTML = '<span class="loading-spinner"></span>';

    try {
        const couponData = await mockCouponAPI(code);
        verificationResult.classList.add('hidden');
        alreadyUsedMsg.classList.add('hidden');

        if (couponData.status === 'unused') {
            // Success Case
            verificationResult.innerHTML = `<div><strong>검증 완료:</strong> 사용 가능한 쿠폰입니다.</div>`;
            verificationResult.className = 'result-container result-pass';
            verificationResult.classList.remove('hidden');

            // Layout Transition
            step2.classList.remove('hidden');
            stepDesc.textContent = '상세 예약 정보와 환불 사유를 입력해 주세요.';
            couponInput.disabled = true;
            btnVerifyCoupon.classList.add('hidden');
            btnSubmitRefund.disabled = false;
        } else {
            // Already Used Case
            alreadyUsedMsg.classList.remove('hidden');
            step2.classList.add('hidden');
        }
    } catch (err) {
        alert('검증 중 오류가 발생했습니다.');
    } finally {
        btnVerifyCoupon.disabled = false;
        btnVerifyCoupon.textContent = '검증하기';
    }
});

/**
 * Handle Special Request Link
 */
btnSpecialApply.addEventListener('click', (e) => {
    e.preventDefault();
    alreadyUsedMsg.classList.add('hidden');
    verificationResult.innerHTML = `<div><strong>특별 신청 모드:</strong> 이미 사용된 코드이나 추가 확인이 필요한 경우입니다.</div>`;
    verificationResult.className = 'result-container result-fail'; // Keep red to indicate exception
    verificationResult.classList.remove('hidden');

    step2.classList.remove('hidden');
    stepDesc.textContent = '중복 신청 사유를 포함하여 상세 정보를 입력해 주세요.';

    // Show reason field and make it mandatory for special requests
    extraReasonContainer.classList.remove('hidden');
    extraReasonLabel.textContent = '특별 신청 사유 (필수)';
    extraReasonTextarea.required = true;
    extraReasonTextarea.placeholder = '이미 사용된 코드임에도 추가 신청이 필요한 구체적인 사유를 적어주세요.';

    couponInput.disabled = true;
    btnVerifyCoupon.classList.add('hidden');
    btnSubmitRefund.disabled = false;
});

/**
 * Handle Refund Reason Change
 */
refundReasonSelect.addEventListener('change', () => {
    // Only toggle if not in special apply mode OR if user switches it
    if (refundReasonSelect.value === 'etc') {
        extraReasonContainer.classList.remove('hidden');
        extraReasonLabel.textContent = '기타 사유 상세 설명';
        extraReasonTextarea.required = true;
    } else if (!btnSpecialApply.classList.contains('hidden')) {
        // Logic for special mode is handled in its click listener, 
        // but if user changes reason back to normal we might want to keep or hide etc.
        // For now, let's just allow the 'etc' logic to override if user touches it.
        extraReasonContainer.classList.add('hidden');
        extraReasonTextarea.required = false;
    }
});

/**
 * Handle Final Submission
 */
refundForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    btnSubmitRefund.disabled = true;
    btnSubmitRefund.innerHTML = '<span class="loading-spinner"></span>';

    const reasonLabel = refundReasonSelect.options[refundReasonSelect.selectedIndex].text;
    const data = {
        userId: session.id,
        date: document.getElementById('request-date').value,
        purchaseDate: document.getElementById('purchase-date').value,
        orderId: document.getElementById('mrt-order-id').value,
        reason: reasonLabel,
        extraReason: extraReasonTextarea.value,
        couponCode: couponInput.value.toUpperCase()
    };

    try {
        await saveRefund(data);
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        resetForm();
        btnVerifyCoupon.classList.remove('hidden');
        await showSection('history');
    } catch (err) {
        alert('처리 중 오류가 발생했습니다.');
        btnSubmitRefund.disabled = false;
        btnSubmitRefund.textContent = '환불 신청 접수 완료';
    }
});

// -- History Rendering Logic (Remains similar) --
const historyList = document.getElementById('history-list');
const filterSearch = document.getElementById('filter-search');
const emptyState = document.getElementById('empty-state');
const historyTable = document.getElementById('history-table');

async function renderHistory() {
    historyList.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 40px;"><span class="loading-spinner"></span></td></tr>';
    const rawData = await getHistory(session.id);
    const searchTerm = filterSearch.value.toLowerCase();
    const filtered = rawData.filter(item =>
        item.mrt_order_id.toLowerCase().includes(searchTerm) ||
        item.coupon_code.toLowerCase().includes(searchTerm)
    );

    if (filtered.length === 0) {
        historyList.innerHTML = '';
        emptyState.classList.remove('hidden');
        historyTable.classList.add('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    historyTable.classList.remove('hidden');
    historyList.innerHTML = filtered.map(item => `
        <tr style="animation: fadeIn 0.4s ease-out;">
            <td style="color: var(--apple-text-secondary);">${new Date(item.request_date).toLocaleDateString()}</td>
            <td style="font-weight: 600;">${item.mrt_order_id}</td>
            <td>${item.refund_reason} ${item.extra_reason ? `<span style="display:block; font-size:12px; color:var(--apple-text-secondary);">${item.extra_reason}</span>` : ''}</td>
            <td style="font-family: monospace;">${item.coupon_code}</td>
            <td><span class="status-badge" style="background: rgba(52, 199, 89, 0.1); color: #1a7f33; padding: 2px 8px; border-radius: 4px; font-size: 13px;">${item.validation_status}</span></td>
        </tr>
    `).join('');
}

filterSearch.addEventListener('input', renderHistory);
document.getElementById('btn-logout').addEventListener('click', logout);
document.getElementById('btn-export-excel').addEventListener('click', async () => {
    const data = await getHistory(session.id);
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "MRT_Refunds");
    XLSX.writeFile(wb, `MRT_Refund_History_${new Date().toISOString().split('T')[0]}.xlsx`);
});
