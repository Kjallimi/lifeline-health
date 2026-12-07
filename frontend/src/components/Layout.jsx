import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { Icon, LogoMark } from './Icons.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/doctors', label: 'Our Doctors' },
  { to: '/clinics', label: 'Clinics' },
];

export function Header() {
  const [open, setOpen] = useState(false);
  // Close the mobile menu after choosing a page.
  const close = () => setOpen(false);

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to="/" className="brand" aria-label="Lifeline Health home">
          <LogoMark />
          <span className="brand__name">Lifeline Health</span>
        </Link>
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <Icon name={open ? 'close' : 'menu'} size={20} />
          Menu
        </button>
        <nav id="site-nav" className="site-nav" aria-label="Main" data-open={open}>
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} onClick={close}>
                  {item.label}
                </NavLink>
              </li>
            ))}
            <li>
              <NavLink to="/book" className="nav-cta" onClick={close}>
                Book an Appointment
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div>
            <h2>Lifeline Health</h2>
            <p>Friendly, everyday healthcare in Lagos, Abuja and Port Harcourt.</p>
          </div>
          <nav aria-label="Footer">
            <h2>Visit</h2>
            <ul>
              <li>
                <Link to="/doctors">Our Doctors</Link>
              </li>
              <li>
                <Link to="/clinics">Clinics and opening hours</Link>
              </li>
              <li>
                <Link to="/book">Book an Appointment</Link>
              </li>
            </ul>
          </nav>
          <div>
            <h2>Emergencies</h2>
            <p>If you need urgent help, contact your local emergency services straight away.</p>
          </div>
        </div>
        <p className="disclaimer">
          <strong>Training project.</strong> Lifeline Health is a fictional organisation created for
          the 10Alytics DevOps Bootcamp. The clinics, doctors and phone numbers are not real. The
          information on this website is not medical advice.
        </p>
      </div>
    </footer>
  );
}

export function Layout() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
