import { STORAGE_KEY_SESSION, signIn } from './common.js';

const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const loginCard = document.querySelector('.login-card');

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const code = document.getElementById('access-code').value.trim();

    const loginBtn = loginForm.querySelector('button');
    const originalBtnText = loginBtn.innerHTML;

    try {
        loginBtn.disabled = true;
        loginBtn.innerHTML = '<span class="loading-spinner"></span> 로그인 중...';

        const user = await signIn(email, code);

        loginError.style.display = 'none';
        localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify({
            id: user.id,
            email: user.email,
            name: user.name,
            type: user.role // MRT or TL
        }));

        if (user.role === 'MRT') {
            window.location.href = 'mrt/index.html';
        } else {
            window.location.href = 'tl/index.html';
        }
    } catch (err) {
        loginError.textContent = err.message;
        loginError.style.display = 'block';
        loginCard.classList.add('shake');
        setTimeout(() => loginCard.classList.remove('shake'), 400);
    } finally {
        loginBtn.disabled = false;
        loginBtn.innerHTML = originalBtnText;
    }
});

// Auto-redirect if already logged in
const session = JSON.parse(localStorage.getItem(STORAGE_KEY_SESSION));
if (session) {
    if (session.type === 'MRT') window.location.href = 'mrt/index.html';
    else window.location.href = 'tl/index.html';
}
