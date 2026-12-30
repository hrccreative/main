import { NavLink, Outlet } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { AccountLinks } from '../../components/AccountButton';

export default function OwnerLayout() {
  const style = { ['--brand' as string]: '#18181b', ['--brand-dark' as string]: '#18181b', ['--brand-accent' as string]: '#c026d3', ['--brand-soft' as string]: '#fdf2f8' };
  return (
    <div className="shell" style={style}>
      <aside className="side" aria-label="Main menu">
        <div className="side-brand">
          <div className="side-logo hrc" aria-hidden="true">
            HRC
          </div>
          <div>
            <div className="side-name">HRC Creative</div>
            <div className="side-sub">Owner view</div>
          </div>
        </div>
        <NavLink to="/owner" end className={({ isActive }) => 'nav' + (isActive ? ' active' : '')}>
          <Icon name="users" />
          <span>
            <span className="nav-label">Clients</span>
            <span className="nav-sub">Everyone at a glance</span>
          </span>
        </NavLink>
        <NavLink to="/owner/tasks" className={({ isActive }) => 'nav' + (isActive ? ' active' : '')}>
          <Icon name="check" />
          <span>
            <span className="nav-label">Tasks</span>
            <span className="nav-sub">Your monthly to-do per client</span>
          </span>
        </NavLink>
        <NavLink to="/owner/new" className={({ isActive }) => 'nav' + (isActive ? ' active' : '')}>
          <Icon name="plus" />
          <span>
            <span className="nav-label">Add a client</span>
            <span className="nav-sub">Brand, colors and logins</span>
          </span>
        </NavLink>
        <div className="side-foot">
          <AccountLinks />
        </div>
      </aside>
      <main className="main">
        <div className="mobile-top">
          <div className="row">
            <div className="side-logo hrc" aria-hidden="true">
              HRC
            </div>
            <b>HRC Creative</b>
          </div>
        </div>
        <Outlet />
      </main>
      <nav className="tabs-bottom" aria-label="Main menu">
        <NavLink to="/owner" end>
          <Icon name="users" />
          Clients
        </NavLink>
        <NavLink to="/owner/tasks">
          <Icon name="check" />
          Tasks
        </NavLink>
        <NavLink to="/owner/new">
          <Icon name="plus" />
          Add client
        </NavLink>
      </nav>
    </div>
  );
}
