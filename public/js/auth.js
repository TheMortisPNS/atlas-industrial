// Auth UI logic
import { t, getLang } from './i18n.js';
import { getState, setState } from './store.js';
import { signIn, signUp, signOut, getUser, sendPasswordReset, updateProfile, changePassword, deleteUserData, getWishlist } from './db.js';
import { showToast, icons } from './ui.js';
import { navigate } from './router.js';

export function validateAFM(afm) {
  return /^\d{9}$/.test(afm) && afm !== '000000000';
}

function pwStrength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[a-zA-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^a-zA-Z0-9]/.test(pw)) s++;
  return s;
}

export async function checkSession() {
  try {
    const user = await getUser();
    if (user) {
      setState({ user });
      const wl = await getWishlist(user.id);
      setState({ wishlist: wl || [] });
    }
  } catch(e) { console.warn('Session check failed', e); }
}

export { signOut, updateProfile, changePassword, deleteUserData };

export function renderLogin(container) {
  container.innerHTML = `
    <div class="page" style="max-width:420px;margin:0 auto">
      <h2 class="fade-up">${t('auth.login')}</h2>
      <form id="login-form">
        <div class="input-group fade-up">
          <label for="login-email">${t('auth.email')}</label>
          <input type="email" id="login-email" class="input-field" required autocomplete="email">
          <div class="input-error"></div>
        </div>
        <div class="input-group fade-up">
          <label for="login-pw">${t('auth.password')}</label>
          <div style="position:relative">
            <input type="password" id="login-pw" class="input-field" required autocomplete="current-password">
            <button type="button" class="btn-ghost" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);padding:8px" id="login-pw-toggle">${icons.eye}</button>
          </div>
          <div class="input-error"></div>
        </div>
        <button type="submit" class="btn btn-primary fade-up" style="width:100%;margin-top:8px" id="login-submit">${t('auth.login')}</button>
      </form>
      <div style="text-align:center;margin-top:16px" class="fade-up">
        <a href="#/register" style="font-size:14px">${t('auth.noAccount')} ${t('auth.register')}</a>
      </div>
      <div style="text-align:center;margin-top:8px" class="fade-up">
        <a href="#/forgot-password" style="font-size:14px">${t('auth.forgot')}</a>
      </div>
    </div>`;

  // Τυλίγει την υπάρχουσα φόρμα σε split layout με φωτογραφία
  const isGreek = getLang() === 'gr';
  const loginFormHtml = container.innerHTML;
  container.innerHTML = `
    <div class="auth-split">
      <aside class="auth-hero" aria-hidden="true">
        <div class="auth-hero-content">
          <span class="auth-hero-brand">Atlas Inc.</span>
          <p class="auth-hero-title">${isGreek ? 'Ο εξοπλισμός σας, πάντα σε λειτουργία.' : 'Keeping your equipment running.'}</p>
          <p class="auth-hero-text">${isGreek ? 'Συντήρηση, επισκευές και ανταλλακτικά σε ένα σημείο.' : 'Maintenance, repairs and spare parts in one place.'}</p>
        </div>
      </aside>
      <div class="auth-panel">${loginFormHtml}</div>
    </div>`;

  const form = container.querySelector('#login-form');
  const pwToggle = container.querySelector('#login-pw-toggle');
  const pwInput = container.querySelector('#login-pw');
  pwToggle?.addEventListener('click', () => { pwInput.type = pwInput.type === 'password' ? 'text' : 'password'; pwToggle.innerHTML = pwInput.type === 'password' ? icons.eye : icons.eyeOff; });
  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = container.querySelector('#login-submit');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
    try {
      const user = await signIn({ email: container.querySelector('#login-email').value, password: pwInput.value });
      setState({ user });
      const wl = await getWishlist(user.id);
      setState({ wishlist: wl || [] });
      showToast(t('auth.login') + ' ✓', 'success');
      const ret = new URLSearchParams(location.hash.split('?')[1] || '').get('return');
      navigate(ret || '#/home');
    } catch(err) {
      showToast(err.message || 'Error', 'error');
    } finally { btn.disabled = false; btn.textContent = t('auth.login'); }
  });
}

export function renderRegister(container) {
  container.innerHTML = `
    <div class="page" style="max-width:420px;margin:0 auto">
      <h2 class="fade-up">${t('auth.register')}</h2>
      <form id="reg-form">
        <div class="input-group fade-up"><label>${t('auth.name')}</label><input type="text" class="input-field" id="reg-name" required><div class="input-error"></div></div>
        <div class="input-group fade-up"><label>${t('auth.email')}</label><input type="email" class="input-field" id="reg-email" required><div class="input-error"></div></div>
        <div class="input-group fade-up"><label>${t('auth.vat')} (ΑΦΜ)</label><input type="text" class="input-field" id="reg-vat" required maxlength="9" pattern="[0-9]{9}" inputmode="numeric"><div class="input-error"></div></div>
        <div class="input-group fade-up">
          <label>${t('auth.password')}</label>
          <div style="position:relative">
            <input type="password" class="input-field" id="reg-pw" required minlength="8">
            <button type="button" class="btn-ghost" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);padding:8px" id="reg-pw-toggle">${icons.eye}</button>
          </div>
          <div class="pw-meter" data-level="0"><span></span><span></span><span></span><span></span></div>
          <div class="input-error"></div>
        </div>
        <div class="input-group fade-up"><label>${t('auth.confirmPw')}</label><input type="password" class="input-field" id="reg-pw2" required><div class="input-error"></div></div>
        <button type="submit" class="btn btn-primary fade-up" style="width:100%;margin-top:8px" id="reg-submit">${t('auth.register')}</button>
      </form>
      <div style="text-align:center;margin-top:16px" class="fade-up">
        <a href="#/login" style="font-size:14px">${t('auth.hasAccount')} ${t('auth.login')}</a>
      </div>
    </div>`;
  const pw = container.querySelector('#reg-pw');
  const meter = container.querySelector('.pw-meter');
  pw?.addEventListener('input', () => { meter.dataset.level = pwStrength(pw.value); });
  const pwToggle = container.querySelector('#reg-pw-toggle');
  pwToggle?.addEventListener('click', () => { pw.type = pw.type === 'password' ? 'text' : 'password'; pwToggle.innerHTML = pw.type === 'password' ? icons.eye : icons.eyeOff; });
  container.querySelector('#reg-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const name = container.querySelector('#reg-name').value.trim();
    const email = container.querySelector('#reg-email').value.trim();
    const vat = container.querySelector('#reg-vat').value.trim();
    const pw1 = pw.value;
    const pw2 = container.querySelector('#reg-pw2').value;
    if (!validateAFM(vat)) { showToast(t('auth.vatInvalid'), 'error'); return; }
    if (pw1 !== pw2) { showToast(t('auth.pwMismatch'), 'error'); return; }
    if (pwStrength(pw1) < 2) { showToast(t('auth.pwWeak'), 'error'); return; }
    const btn = container.querySelector('#reg-submit');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
    try {
      const user = await signUp({ email, password: pw1, full_name: name, vat });
      // Auto-login after registration
      const loggedIn = await signIn({ email, password: pw1 });
      setState({ user: loggedIn });
      showToast(t('auth.register') + ' ✓', 'success');
      navigate('#/home');
    } catch(err) { showToast(err.message || 'Error', 'error'); }
    finally { btn.disabled = false; btn.textContent = t('auth.register'); }
  });
}

export function renderForgotPassword(container) {
  container.innerHTML = `<div class="page" style="max-width:420px;margin:0 auto">
    <h2 class="fade-up">${t('forgot.title')}</h2>
    <form id="forgot-form" style="margin-top:24px">
      <div class="input-group fade-up"><label>${t('auth.email')}</label><input type="email" class="input-field" id="forgot-email" required><div class="input-error"></div></div>
      <button type="submit" class="btn btn-primary fade-up" style="width:100%">${t('forgot.send')}</button>
    </form></div>`;

  container.querySelector('#forgot-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = container.querySelector('#forgot-form button[type="submit"]');
    const email = container.querySelector('#forgot-email').value.trim();
    btn.disabled = true;
    try {
      await sendPasswordReset(email);
      showToast(
        getLang() === 'gr'
          ? 'Σου στείλαμε email επαναφοράς κωδικού. Έλεγξε τα εισερχόμενά σου.'
          : 'We sent you a password reset email. Please check your inbox.',
        'success'
      );
      navigate('#/login');
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
    }
  });
}
