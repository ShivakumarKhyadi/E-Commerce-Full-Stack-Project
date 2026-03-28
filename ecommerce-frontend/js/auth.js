// auth.js — Login & Register Page Logic

document.addEventListener('DOMContentLoaded', () => {
    if (Auth.isLoggedIn()) { window.location.href = 'index.html'; return; }

    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = loginForm.querySelector('[type=submit]');
            const email = loginForm.querySelector('#email').value.trim();
            const password = loginForm.querySelector('#password').value;
            if (!email || !password) { showToast('Please fill in all fields', 'warning'); return; }
            setButtonLoading(btn, true, 'Signing in...');
            try {
                const resp = await API.auth.login(email, password);
                if (resp?.success && resp.data) {
                    Auth.setToken(resp.data.token);
                    Auth.setUser(resp.data);
                    showToast(`Welcome back, ${resp.data.firstName}!`, 'success');
                    setTimeout(() => { window.location.href = Auth.isAdmin() ? 'admin.html' : 'index.html'; }, 800);
                }
            } catch (err) {
                showToast(err.message || 'Login failed.', 'error');
            } finally { setButtonLoading(btn, false); }
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = registerForm.querySelector('[type=submit]');
            const data = {
                firstName: registerForm.querySelector('#firstName').value.trim(),
                lastName: registerForm.querySelector('#lastName').value.trim(),
                email: registerForm.querySelector('#email').value.trim(),
                password: registerForm.querySelector('#password').value,
                phone: registerForm.querySelector('#phone')?.value.trim() || '',
                address: registerForm.querySelector('#address')?.value.trim() || ''
            };
            const confirmPass = registerForm.querySelector('#confirmPassword')?.value;
            if (!data.firstName || !data.lastName || !data.email || !data.password) { showToast('Fill all required fields', 'warning'); return; }
            if (data.password.length < 6) { showToast('Password min 6 chars', 'warning'); return; }
            if (confirmPass && data.password !== confirmPass) { showToast('Passwords do not match', 'error'); return; }
            setButtonLoading(btn, true, 'Creating account...');
            try {
                const resp = await API.auth.register(data);
                if (resp?.success && resp.data) {
                    Auth.setToken(resp.data.token);
                    Auth.setUser(resp.data);
                    showToast('Account created! Welcome!', 'success');
                    setTimeout(() => { window.location.href = 'index.html'; }, 800);
                }
            } catch (err) {
                showToast(err.message || 'Registration failed.', 'error');
            } finally { setButtonLoading(btn, false); }
        });

        const passInput = registerForm.querySelector('#password');
        const strengthBar = document.getElementById('password-strength');
        if (passInput && strengthBar) {
            passInput.addEventListener('input', () => {
                const v = passInput.value;
                let s = 0;
                if (v.length >= 6) s++; if (v.length >= 10) s++;
                if (/[A-Z]/.test(v)) s++; if (/[0-9]/.test(v)) s++; if (/[^A-Za-z0-9]/.test(v)) s++;
                const colors = ['','#ef4444','#f59e0b','#f59e0b','#10b981','#10b981'];
                const labels = ['','Weak','Fair','Good','Strong','Very Strong'];
                strengthBar.style.width = (s * 20) + '%';
                strengthBar.style.background = colors[s] || '';
                const lbl = document.getElementById('strength-label');
                if (lbl) lbl.textContent = labels[s] || '';
            });
        }
    }

    document.querySelectorAll('[data-toggle-pass]').forEach(btn => {
        btn.addEventListener('click', () => {
            const input = document.querySelector(btn.dataset.togglePass);
            if (!input) return;
            input.type = input.type === 'password' ? 'text' : 'password';
            btn.textContent = input.type === 'password' ? '👁' : '🙈';
        });
    });
});
