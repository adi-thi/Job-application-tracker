document.addEventListener('DOMContentLoaded', () => {
    // Check if we are already logged in
    const storedToken = localStorage.getItem('supabaseToken');
    if (storedToken) {
        // Redirect to dashboard immediately if we already have a token
        window.location.href = 'dashboard.html';
        return;
    }

    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const authMessage = document.getElementById('authMessage');

    const showMessage = (msg, isError = true) => {
        authMessage.textContent = msg;
        authMessage.className = `mt-3 fw-medium ${isError ? 'text-danger' : 'text-success'}`;
        authMessage.classList.remove('d-none');
    };

    const setButtonLoading = (activeFormId, isLoading) => {
        const btn = document.querySelector(`#${activeFormId} button[type="submit"]`);
        if (isLoading) {
            btn.dataset.originalText = btn.innerHTML;
            btn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Loading...';
            btn.disabled = true;
        } else {
            btn.innerHTML = btn.dataset.originalText;
            btn.disabled = false;
        }
    };

    // ----- SIGNUP LOGIC -----
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('signupEmail').value;
        const password = document.getElementById('signupPassword').value;

        try {
            setButtonLoading('signupForm', true);
            authMessage.classList.add('d-none');

            if (!window.supabaseClient) {
                throw new Error('Supabase client failed to initialize. Please check your config.');
            }

            const { data, error } = await window.supabaseClient.auth.signUp({
                email: email,
                password: password,
            });

            if (error) throw error;

            showMessage('Account created successfully! You can now log in.', false);
            // Switch to login tab
            document.getElementById('login-tab').click();
            document.getElementById('loginEmail').value = email;

        } catch (error) {
            showMessage(error.message || 'An error occurred during sign up.');
        } finally {
            setButtonLoading('signupForm', false);
        }
    });

    // ----- LOGIN LOGIC -----
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        try {
            setButtonLoading('loginForm', true);
            authMessage.classList.add('d-none');

            if (!window.supabaseClient) {
                throw new Error('Supabase client failed to initialize. Please check your config.');
            }

            const { data, error } = await window.supabaseClient.auth.signInWithPassword({
                email: email,
                password: password,
            });

            if (error) throw error;

            // Success! Store the JWT token
            localStorage.setItem('supabaseToken', data.session.access_token);
            
            // Redirect to dashboard
            window.location.href = 'dashboard.html';

        } catch (error) {
            showMessage(error.message || 'Invalid login credentials');
        } finally {
            setButtonLoading('loginForm', false);
        }
    });
});
