import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, UserRound, BookOpen } from 'lucide-react';
import { authApi, type AppUser } from '@/lib/api';
import './auth.css';

type Props = { mode: 'login' | 'register'; onAuthenticated: (user: AppUser) => Promise<void> };

export default function AuthPage({ mode, onAuthenticated }: Props) {
  const navigate = useNavigate();
  const isRegister = mode === 'register';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(''); setBusy(true);
    try {
      const result = isRegister
        ? await authApi.register(name, email, password)
        : await authApi.login(email, password);
      await onAuthenticated(result.user);
      navigate(result.user.role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Tidak dapat memproses permintaan.');
    } finally { setBusy(false); }
  };

  return (
    <main className="auth-page">
      <div className="auth-ambient auth-ambient--one" /><div className="auth-ambient auth-ambient--two" />
      <div className="auth-layout">
        <section className="auth-intro">
          <Link to="/login" className="auth-brand"><img src="/icons/icon.svg" alt="" /><span><strong>ruang riset</strong><small>PLATFORM RISET DIGITAL</small></span></Link>
          <div className="auth-intro-copy">
            <span className="auth-eyebrow"><span /> BELAJAR · BERLATIH · BERTUMBUH</span>
            <h1>Bangun pemahaman.<br /><em>Rancang penelitian.</em></h1>
            <p>Satu ruang untuk mempelajari statistik, merancang penelitian, mengolah data, dan berdiskusi bersama komunitas.</p>
            <div className="auth-benefits"><span><BookOpen size={17} /> Materi dan simulasi terarah</span><span><ShieldCheck size={17} /> Progres belajar dipisahkan per akun</span></div>
          </div>
          <div className="auth-intro-foot">RUANG RISET · BPS KOTA JAKARTA TIMUR</div>
        </section>
        <section className="auth-panel-wrap">
          <div className="auth-panel">
            <div className="auth-panel__icon"><LockKeyhole size={21} /></div>
            <span className="auth-panel__eyebrow">AKUN RUANG RISET</span>
            <h2>{isRegister ? 'Buat akun baru' : 'Selamat datang kembali'}</h2>
            <p>{isRegister ? 'Daftarkan akun untuk menyimpan progres belajar dan berpartisipasi dalam komunitas.' : 'Masuk untuk melanjutkan perjalanan belajar dan penelitianmu.'}</p>
            <form onSubmit={submit} className="auth-form">
              {isRegister && <label className="auth-field"><span>Nama lengkap</span><div><UserRound size={17} /><input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="Nama yang ditampilkan" minLength={2} maxLength={80} required /></div></label>}
              <label className="auth-field"><span>Email</span><div><Mail size={17} /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="nama@email.com" required /></div></label>
              <label className="auth-field"><span>Kata sandi</span><div><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isRegister ? 'new-password' : 'current-password'} placeholder={isRegister ? 'Minimal 10 karakter' : 'Masukkan kata sandi'} minLength={isRegister ? 10 : 1} maxLength={128} required /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
              {error && <div className="auth-error" role="alert">{error}</div>}
              <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Memproses…' : isRegister ? 'Buat akun' : 'Masuk ke aplikasi'} <ArrowRight size={17} /></button>
            </form>
            <div className="auth-switch">{isRegister ? 'Sudah memiliki akun?' : 'Belum memiliki akun?'} <Link to={isRegister ? '/login' : '/daftar'}>{isRegister ? 'Masuk' : 'Daftar sekarang'}</Link></div>
          </div>
          <div className="auth-security-note"><ShieldCheck size={15} /> Sesi masuk dilindungi dan akses admin dibatasi berdasarkan peran akun.</div>
        </section>
      </div>
    </main>
  );
}
